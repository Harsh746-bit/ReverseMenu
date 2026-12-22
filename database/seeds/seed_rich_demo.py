"""Idempotent rich demo seed populating Student, Restaurant, Delivery, and Admin dashboards."""

from datetime import timedelta
from uuid import uuid4

from sqlalchemy import select

from backend.admin.models import AuditLog
from backend.authentication.models import Role, User
from backend.commitments.models import Commitment
from backend.core.database import session_scope
from backend.core.models import Campus, CollectionPoint
from backend.deliveries.models import DeliveryPartnerProfile
from backend.demands.models import Bookmark, Demand, Parcel, Seat
from backend.offers.models import KitchenBatch, OfferItem, PriceTier, RestaurantOffer, utcnow
from backend.orders.models import Batch, Event, History, Item, Order, Payment, Quote, Settlement, Trip
from backend.pricing.service import snapshot
from backend.restaurants.models import RestaurantProfile


def _make_synthetic_student(db, role_id: int, idx: int) -> User:
    email = f"demo.peer.{idx}@simulation.invalid"
    user = db.scalar(select(User).filter_by(email=email))
    if user:
        return user
    user = User(
        full_name=f"Campus Peer {idx}",
        email=email,
        password_hash="!",
        role_id=role_id,
        is_active=False,
        is_demo=True,
    )
    db.add(user)
    db.flush()
    return user


def run_rich_seed() -> dict:
    with session_scope() as db:
        campus = db.scalar(select(Campus).where(Campus.name == "MIT Academy of Engineering"))
        hostel_gate = db.scalar(
            select(CollectionPoint).where(
                CollectionPoint.campus_id == campus.id,
                CollectionPoint.name == "Hostel Gate",
            )
        )
        main_gate = db.scalar(
            select(CollectionPoint).where(
                CollectionPoint.campus_id == campus.id,
                CollectionPoint.name == "Main Gate",
            )
        )
        student = db.scalar(select(User).filter_by(email="student@example.test"))
        restaurant = db.scalar(
            select(RestaurantProfile)
            .join(User)
            .where(User.email == "restaurant@example.test")
        )
        rider = db.scalar(
            select(DeliveryPartnerProfile)
            .join(User)
            .where(User.email == "delivery@example.test")
        )
        student_role = db.scalar(select(Role.id).filter_by(name="STUDENT"))

        if not all([campus, hostel_gate, main_gate, student, restaurant, rider, student_role]):
            raise RuntimeError("Run python -m database.seeds.seed_dev first.")

        existing = db.scalar(
            select(RestaurantOffer).filter_by(
                title="Maharaja Veg Thali", scenario=None, is_demo=True
            )
        )
        if existing:
            return {"status": "already_seeded", "offer_id": existing.id}

        now = utcnow()
        peers = [_make_synthetic_student(db, student_role, i) for i in range(1, 49)]

        # 1. Open Student Demands (Rooms)
        d1 = Demand(
            campus_id=campus.id,
            point_id=hostel_gate.id,
            title="Maharaja Veg Thali",
            diet="Vegetarian",
            components=[
                {"item_name": "Roti", "quantity_per_meal": 3, "unit": "pcs"},
                {"item_name": "Paneer Masala", "quantity_per_meal": 1, "unit": "portion"},
                {"item_name": "Dal Tadka", "quantity_per_meal": 1, "unit": "portion"},
                {"item_name": "Jeera Rice", "quantity_per_meal": 1, "unit": "portion"},
            ],
            start=now + timedelta(hours=4),
            end=now + timedelta(hours=5),
            closes_at=now + timedelta(hours=3, minutes=30),
        )
        d2 = Demand(
            campus_id=campus.id,
            point_id=hostel_gate.id,
            title="Hyderabadi Veg Biryani Bowl",
            diet="Vegetarian",
            components=[
                {"item_name": "Veg Dum Biryani", "quantity_per_meal": 1, "unit": "bowl"},
                {"item_name": "Mirchi Ka Salan", "quantity_per_meal": 1, "unit": "cup"},
                {"item_name": "Raita", "quantity_per_meal": 1, "unit": "cup"},
            ],
            start=now + timedelta(hours=5),
            end=now + timedelta(hours=6),
            closes_at=now + timedelta(hours=4),
        )
        d3 = Demand(
            campus_id=campus.id,
            point_id=hostel_gate.id,
            title="Paneer Tikka Rice Bowl",
            diet="Vegetarian",
            components=[
                {"item_name": "Paneer Tikka", "quantity_per_meal": 6, "unit": "pcs"},
                {"item_name": "Herb Rice", "quantity_per_meal": 1, "unit": "bowl"},
            ],
            start=now + timedelta(hours=6),
            end=now + timedelta(hours=7),
            closes_at=now + timedelta(hours=5),
        )
        d4 = Demand(
            campus_id=campus.id,
            point_id=main_gate.id,
            title="Masala Dosa + Filter Coffee",
            diet="Vegetarian",
            components=[
                {"item_name": "Masala Dosa", "quantity_per_meal": 1, "unit": "pcs"},
                {"item_name": "Filter Coffee", "quantity_per_meal": 1, "unit": "cup"},
            ],
            start=now + timedelta(hours=3),
            end=now + timedelta(hours=4),
            closes_at=now + timedelta(hours=2, minutes=30),
        )
        db.add_all([d1, d2, d3, d4])
        db.flush()

        for peer in peers[:18]:
            db.add(Seat(demand_id=d1.id, user_id=peer.id, quantity=1, cap=8900))
        for peer in peers[:11]:
            db.add(Seat(demand_id=d2.id, user_id=peer.id, quantity=1, cap=10500))
        for peer in peers[:8]:
            db.add(Seat(demand_id=d3.id, user_id=peer.id, quantity=1, cap=11000))
        db.add(Seat(demand_id=d3.id, user_id=student.id, quantity=1, cap=10500))
        for peer in peers[:6]:
            db.add(Seat(demand_id=d4.id, user_id=peer.id, quantity=1, cap=8500))

        # 2. Open Restaurant Offers (Almost unlocked + live deals, non-overlapping prep windows)
        o1 = RestaurantOffer(
            restaurant_profile_id=restaurant.id,
            campus_id=campus.id,
            demand_cluster_id=d1.id,
            title="Maharaja Veg Thali",
            description="Complete North Indian thali with 3 butter rotis, paneer, dal, and jeera rice.",
            dietary_tag="Vegetarian",
            reference_price_paise=12900,
            maximum_capacity=60,
            minimum_quantity=10,
            closes_at=now + timedelta(hours=3, minutes=30),
            collection_point_id=hostel_gate.id,
            delivery_start=now + timedelta(hours=4),
            delivery_end=now + timedelta(hours=5),
            is_demo=True,
            items=[
                OfferItem(item_name="Roti", quantity_per_meal=3, unit="pcs"),
                OfferItem(item_name="Paneer Masala", quantity_per_meal=1, unit="portion"),
                OfferItem(item_name="Dal Tadka", quantity_per_meal=1, unit="portion"),
                OfferItem(item_name="Jeera Rice", quantity_per_meal=1, unit="portion"),
            ],
            tiers=[
                PriceTier(minimum_quantity=10, unit_price_paise=10900),
                PriceTier(minimum_quantity=20, unit_price_paise=9900),
                PriceTier(minimum_quantity=30, unit_price_paise=8900),
                PriceTier(minimum_quantity=40, unit_price_paise=8400),
                PriceTier(minimum_quantity=50, unit_price_paise=7900),
            ],
        )
        o2 = RestaurantOffer(
            restaurant_profile_id=restaurant.id,
            campus_id=campus.id,
            demand_cluster_id=d2.id,
            title="Hyderabadi Veg Biryani Bowl",
            description="Slow-cooked dum biryani served with salan and cool boondi raita.",
            dietary_tag="Vegetarian",
            reference_price_paise=14900,
            maximum_capacity=40,
            minimum_quantity=10,
            closes_at=now + timedelta(hours=6),
            collection_point_id=hostel_gate.id,
            delivery_start=now + timedelta(hours=7),
            delivery_end=now + timedelta(hours=8),
            is_demo=True,
            items=[
                OfferItem(item_name="Veg Dum Biryani", quantity_per_meal=1, unit="bowl"),
                OfferItem(item_name="Mirchi Ka Salan", quantity_per_meal=1, unit="cup"),
                OfferItem(item_name="Raita", quantity_per_meal=1, unit="cup"),
            ],
            tiers=[
                PriceTier(minimum_quantity=10, unit_price_paise=11900),
                PriceTier(minimum_quantity=20, unit_price_paise=9900),
                PriceTier(minimum_quantity=30, unit_price_paise=8900),
            ],
        )
        o3 = RestaurantOffer(
            restaurant_profile_id=restaurant.id,
            campus_id=campus.id,
            demand_cluster_id=None,
            title="Paneer Butter Masala & 3 Roti",
            description="Rich tomato-cashew paneer gravy paired with 3 soft tandoori rotis.",
            dietary_tag="Vegetarian",
            reference_price_paise=13900,
            maximum_capacity=40,
            minimum_quantity=10,
            closes_at=now + timedelta(hours=9),
            collection_point_id=hostel_gate.id,
            delivery_start=now + timedelta(hours=10),
            delivery_end=now + timedelta(hours=11),
            is_demo=True,
            items=[
                OfferItem(item_name="Paneer Butter Masala", quantity_per_meal=1, unit="portion"),
                OfferItem(item_name="Tandoori Roti", quantity_per_meal=3, unit="pcs"),
            ],
            tiers=[
                PriceTier(minimum_quantity=10, unit_price_paise=10900),
                PriceTier(minimum_quantity=20, unit_price_paise=9500),
                PriceTier(minimum_quantity=30, unit_price_paise=8500),
            ],
        )
        db.add_all([o1, o2, o3])
        db.flush()
        db.add_all([
            KitchenBatch(offer_id=o1.id, restaurant_profile_id=restaurant.id),
            KitchenBatch(offer_id=o2.id, restaurant_profile_id=restaurant.id),
            KitchenBatch(offer_id=o3.id, restaurant_profile_id=restaurant.id),
        ])
        db.flush()

        # Commitments for Offer 1 (43 at ₹84 + 4 conditional at ₹80 -> 3 away from ₹79)
        for peer in peers[:43]:
            db.add(
                Commitment(
                    offer_id=o1.id,
                    student_id=peer.id,
                    offer_version=o1.version,
                    quantity=1,
                    max_unit_price_paise=8400,
                    allow_conditional=True,
                    request_key=uuid4().hex,
                    original=uuid4().hex,
                    expires_at=o1.closes_at,
                )
            )
        for peer in peers[43:47]:
            db.add(
                Commitment(
                    offer_id=o1.id,
                    student_id=peer.id,
                    offer_version=o1.version,
                    quantity=1,
                    max_unit_price_paise=8000,
                    allow_conditional=True,
                    request_key=uuid4().hex,
                    original=uuid4().hex,
                    expires_at=o1.closes_at,
                )
            )

        # Commitments for Offer 2 (18 at ₹119 -> 2 away from ₹99)
        for peer in peers[:18]:
            db.add(
                Commitment(
                    offer_id=o2.id,
                    student_id=peer.id,
                    offer_version=o2.version,
                    quantity=1,
                    max_unit_price_paise=11900,
                    allow_conditional=True,
                    request_key=uuid4().hex,
                    original=uuid4().hex,
                    expires_at=o2.closes_at,
                )
            )

        # Commitments for Offer 3 (20 peers + 2 meals from demo student = 22)
        for peer in peers[:20]:
            db.add(
                Commitment(
                    offer_id=o3.id,
                    student_id=peer.id,
                    offer_version=o3.version,
                    quantity=1,
                    max_unit_price_paise=10900,
                    allow_conditional=False,
                    request_key=uuid4().hex,
                    original=uuid4().hex,
                    expires_at=o3.closes_at,
                )
            )
        db.add(
            Commitment(
                offer_id=o3.id,
                student_id=student.id,
                offer_version=o3.version,
                quantity=2,
                max_unit_price_paise=10500,
                allow_conditional=False,
                request_key=uuid4().hex,
                original=uuid4().hex,
                expires_at=o3.closes_at,
            )
        )
        db.flush()

        for offer in (o1, o2, o3):
            snapshot(db, offer)

        db.add(Bookmark(user_id=student.id, kind="offer", target=o1.id))
        db.add(Bookmark(user_id=student.id, kind="demand", target=d1.id))

        # 3. Active Dispatched Batch (gives Student active order + pickup code, Rider active trip, Kitchen dispatched)
        o_active = RestaurantOffer(
            restaurant_profile_id=restaurant.id,
            campus_id=campus.id,
            title="Executive North Indian Thali",
            description="Freshly packed evening thali batch currently out for campus delivery.",
            dietary_tag="Vegetarian",
            reference_price_paise=12900,
            maximum_capacity=30,
            minimum_quantity=10,
            status="LOCKED",
            closes_at=now - timedelta(minutes=30),
            collection_point_id=hostel_gate.id,
            delivery_start=now + timedelta(minutes=15),
            delivery_end=now + timedelta(minutes=75),
            is_demo=True,
            items=[
                OfferItem(item_name="Butter Roti", quantity_per_meal=3, unit="pcs"),
                OfferItem(item_name="Shahi Paneer", quantity_per_meal=1, unit="portion"),
            ],
            tiers=[PriceTier(minimum_quantity=10, unit_price_paise=8900)],
        )
        db.add(o_active)
        db.flush()
        db.add(KitchenBatch(offer_id=o_active.id, restaurant_profile_id=restaurant.id, status="DISPATCHED"))
        c_stu = Commitment(
            offer_id=o_active.id,
            student_id=student.id,
            offer_version=1,
            quantity=2,
            max_unit_price_paise=9500,
            status="ELIGIBLE",
            allow_conditional=False,
            request_key=uuid4().hex,
            original=uuid4().hex,
            expires_at=o_active.closes_at,
        )
        c_peer = Commitment(
            offer_id=o_active.id,
            student_id=peers[0].id,
            offer_version=1,
            quantity=10,
            max_unit_price_paise=9500,
            status="ELIGIBLE",
            allow_conditional=False,
            request_key=uuid4().hex,
            original=uuid4().hex,
            expires_at=o_active.closes_at,
        )
        db.add_all([c_stu, c_peer])
        db.flush()
        b_active = Batch(
            id=o_active.id,
            status="LOCKED",
            price=8900,
            quantity=12,
            terms={
                "title": o_active.title,
                "pickup": restaurant.restaurant_name,
                "destination": "Hostel Gate",
                "reference": 12900,
                "items": [["Butter Roti", 3, "pcs"], ["Shahi Paneer", 1, "portion"]],
                "start": o_active.delivery_start.isoformat(),
                "end": o_active.delivery_end.isoformat(),
                "fee": 1000,
                "delivery": 500,
                "tax": 200,
                "cost": 4800,
            },
        )
        db.add(b_active)
        db.flush()
        db.add(
            Quote(
                offer_id=o_active.id,
                version=1,
                snapshot={
                    "offer_id": o_active.id,
                    "status": "LOCKED",
                    "current_unit_price_paise": 8900,
                    "eligible_meals": 12,
                    "waiting_meals": 0,
                    "maximum_capacity": 30,
                    "next_threshold": None,
                    "next_unit_price_paise": None,
                    "additional_eligible_meals_needed": None,
                    "version": 1,
                },
            )
        )
        ord_stu = Order(
            batch_id=b_active.id,
            commitment_id=c_stu.id,
            student_id=student.id,
            quantity=2,
            amount=17800,
            status="DISPATCHED",
        )
        ord_peer = Order(
            batch_id=b_active.id,
            commitment_id=c_peer.id,
            student_id=peers[0].id,
            quantity=10,
            amount=89000,
            status="DISPATCHED",
        )
        db.add_all([ord_stu, ord_peer])
        db.flush()
        db.add_all([
            Item(order_id=ord_stu.id, name="Butter Roti", quantity=6, unit="pcs"),
            Item(order_id=ord_stu.id, name="Shahi Paneer", quantity=2, unit="portion"),
            History(order_id=ord_stu.id, status="LOCKED"),
            History(order_id=ord_stu.id, status="PAID"),
            History(order_id=ord_stu.id, status="DISPATCHED"),
            Payment(order_id=ord_stu.id, status="CAPTURED", amount=17800, refunded=0),
            Payment(order_id=ord_peer.id, status="CAPTURED", amount=89000, refunded=0),
        ])
        trip_active = Trip(
            batch_id=b_active.id,
            sequence=1,
            rider_id=rider.id,
            quantity=12,
            status="ARRIVED_AT_CAMPUS",
            code="482910",
            expires=now + timedelta(hours=2),
        )
        db.add(trip_active)
        db.flush()
        db.add_all([
            Parcel(
                trip_id=trip_active.id,
                order_id=ord_stu.id,
                quantity=2,
                code="482910",
                expires=now + timedelta(hours=2),
            ),
            Parcel(
                trip_id=trip_active.id,
                order_id=ord_peer.id,
                quantity=10,
                code="739104",
                expires=now + timedelta(hours=2),
            ),
        ])

        # 4. Completed & Settled Batch (populates Analytics, Settlements, Rider Earnings & History)
        o_done = RestaurantOffer(
            restaurant_profile_id=restaurant.id,
            campus_id=campus.id,
            title="Classic Masala Dosa Combo",
            description="Completed lunch batch settled with hostel students.",
            dietary_tag="Vegetarian",
            reference_price_paise=11900,
            maximum_capacity=30,
            minimum_quantity=10,
            status="LOCKED",
            closes_at=now - timedelta(hours=5),
            collection_point_id=hostel_gate.id,
            delivery_start=now - timedelta(hours=4),
            delivery_end=now - timedelta(hours=3),
            is_demo=True,
            items=[OfferItem(item_name="Masala Dosa", quantity_per_meal=1, unit="pcs")],
            tiers=[PriceTier(minimum_quantity=10, unit_price_paise=7900)],
        )
        db.add(o_done)
        db.flush()
        db.add(KitchenBatch(offer_id=o_done.id, restaurant_profile_id=restaurant.id, status="COMPLETED"))
        c_done = Commitment(
            offer_id=o_done.id,
            student_id=student.id,
            offer_version=1,
            quantity=2,
            max_unit_price_paise=8500,
            status="ELIGIBLE",
            allow_conditional=False,
            request_key=uuid4().hex,
            original=uuid4().hex,
            expires_at=o_done.closes_at,
        )
        c_done_peer = Commitment(
            offer_id=o_done.id,
            student_id=peers[1].id,
            offer_version=1,
            quantity=10,
            max_unit_price_paise=8500,
            status="ELIGIBLE",
            allow_conditional=False,
            request_key=uuid4().hex,
            original=uuid4().hex,
            expires_at=o_done.closes_at,
        )
        db.add_all([c_done, c_done_peer])
        db.flush()
        b_done = Batch(
            id=o_done.id,
            status="LOCKED",
            price=7900,
            quantity=12,
            terms={
                "title": o_done.title,
                "pickup": restaurant.restaurant_name,
                "destination": "Hostel Gate",
                "reference": 11900,
                "items": [["Masala Dosa", 1, "pcs"]],
                "start": o_done.delivery_start.isoformat(),
                "end": o_done.delivery_end.isoformat(),
                "fee": 1000,
                "delivery": 500,
                "tax": 200,
                "cost": 4800,
            },
        )
        db.add(b_done)
        db.flush()
        db.add(
            Quote(
                offer_id=o_done.id,
                version=1,
                snapshot={
                    "offer_id": o_done.id,
                    "status": "LOCKED",
                    "current_unit_price_paise": 7900,
                    "eligible_meals": 12,
                    "waiting_meals": 0,
                    "maximum_capacity": 30,
                    "next_threshold": None,
                    "next_unit_price_paise": None,
                    "additional_eligible_meals_needed": None,
                    "version": 1,
                },
            )
        )
        ord_done = Order(
            batch_id=b_done.id,
            commitment_id=c_done.id,
            student_id=student.id,
            quantity=2,
            amount=15800,
            status="DELIVERED",
        )
        ord_done_peer = Order(
            batch_id=b_done.id,
            commitment_id=c_done_peer.id,
            student_id=peers[1].id,
            quantity=10,
            amount=79000,
            status="DELIVERED",
        )
        db.add_all([ord_done, ord_done_peer])
        db.flush()
        db.add_all([
            History(order_id=ord_done.id, status="LOCKED"),
            History(order_id=ord_done.id, status="PAID"),
            History(order_id=ord_done.id, status="DELIVERED"),
            Payment(order_id=ord_done.id, status="CAPTURED", amount=15800, refunded=0),
            Payment(order_id=ord_done_peer.id, status="CAPTURED", amount=79000, refunded=0),
            Settlement(
                batch_id=b_done.id,
                gross=94800,
                payout=74400,
                contribution=16800,
                savings=48000,
            ),
        ])
        trip_done = Trip(
            batch_id=b_done.id,
            sequence=1,
            rider_id=rider.id,
            quantity=12,
            status="DELIVERED",
            code="195823",
            expires=now - timedelta(hours=2),
        )
        db.add(trip_done)
        db.flush()
        db.add_all([
            Parcel(
                trip_id=trip_done.id,
                order_id=ord_done.id,
                quantity=2,
                code="195823",
                expires=now - timedelta(hours=2),
                collected_at=now - timedelta(hours=3),
            ),
            Parcel(
                trip_id=trip_done.id,
                order_id=ord_done_peer.id,
                quantity=10,
                code="552901",
                expires=now - timedelta(hours=2),
                collected_at=now - timedelta(hours=3),
            ),
            Event(room=f"user-{student.id}", name="tier.unlocked", offer_id=o1.id, data={"price_paise": 8400}),
            Event(room=f"user-{student.id}", name="order.dispatched", offer_id=o_active.id, data={"trip_id": trip_active.id}),
            AuditLog(
                actor_user_id=student.id,
                action="seed.rich_demo",
                entity_type="offer",
                entity_id=str(o1.id),
            ),
        ])
        return {
            "status": "seeded",
            "demands": [d1.id, d2.id, d3.id, d4.id],
            "offers": [o1.id, o2.id, o3.id, o_active.id, o_done.id],
        }


if __name__ == "__main__":
    print(run_rich_seed())
