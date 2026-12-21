"""30 realistic synthetic campus demand records (Asia/Kolkata dynamic dates, demo mode only)."""

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from backend.restaurants.schemas import AnonymizedDemandCluster


_IST = ZoneInfo("Asia/Kolkata")


def build_demo_campus_demands() -> list[AnonymizedDemandCluster]:
    now_ist = datetime.now(_IST)
    today_str = now_ist.strftime("%Y-%m-%d")

    specs = [
        (101, "MIT Academy of Engineering", "Hostel Gate", "Maharaja Veg Thali", "Vegetarian", "Dinner", 43, "19:30 - 20:00 IST", 7500, 8500, ["3 Rotis", "Paneer Masala", "Dal Tadka", "Jeera Rice", "Gulab Jamun"], 110),
        (102, "MIT Academy of Engineering", "Main Gate", "Rajma Chawal", "Vegetarian", "Lunch", 28, "13:00 - 13:30 IST", 6500, 8000, ["Rajma Curry", "Steamed Basmati Rice", "Boondi Raita", "Onion Salad"], 160),
        (103, "MIT Academy of Engineering", "Campus Collection Point", "Chicken Biryani", "Non-Vegetarian", "Dinner", 34, "20:00 - 20:30 IST", 9500, 11500, ["Dum Chicken Biryani", "Mirchi Ka Salan", "Raita"], 220),
        (104, "MIT Academy of Engineering", "Hostel Gate", "Paneer Thali", "Vegetarian", "Dinner", 52, "19:45 - 20:15 IST", 8000, 9500, ["3 Butter Rotis", "Paneer Butter Masala", "Dal Fry", "Rice"], 85),
        (105, "MIT Academy of Engineering", "Hostel Gate", "Veg Biryani", "Vegetarian", "Lunch", 39, "12:45 - 13:15 IST", 7000, 8500, ["Subz Dum Biryani", "Vegetable Raita", "Papad"], 140),
        (106, "MIT Academy of Engineering", "Main Gate", "Paneer Rice Bowl", "Vegetarian", "Lunch", 24, "13:15 - 13:45 IST", 7500, 9000, ["Smoked Paneer Cubes", "Jeera Rice", "Makhani Gravy"], 195),
        (107, "MIT Academy of Engineering", "Hostel Gate", "Pav Bhaji", "Vegetarian", "Dinner", 46, "19:00 - 19:30 IST", 6500, 7900, ["2 Butter Pav", "Spiced Bhaji", "Chopped Onions & Lemon"], 70),
        (108, "MIT Academy of Engineering", "Main Gate", "Misal Pav", "Vegan", "Breakfast", 31, "08:30 - 09:00 IST", 5000, 6500, ["Sprouts Misal", "2 Ladi Pav", "Farsan", "Lemon"], 120),
        (109, "MIT Academy of Engineering", "Campus Collection Point", "Chole Bhature", "Vegetarian", "Lunch", 41, "13:00 - 13:30 IST", 7000, 8500, ["2 Fluffy Bhature", "Pindi Chole", "Pickle & Onion"], 175),
        (110, "MIT Academy of Engineering", "Main Gate", "Masala Dosa", "Vegan", "Breakfast", 36, "08:15 - 08:45 IST", 5500, 7000, ["Crispy Masala Dosa", "Sambar", "Coconut Chutney"], 95),
        (111, "MIT Academy of Engineering", "Hostel Gate", "Idli Vada", "Vegan", "Breakfast", 29, "08:00 - 08:30 IST", 4500, 6000, ["3 Steamed Idlis", "1 Medu Vada", "Sambar & Chutney"], 240),
        (112, "MIT Academy of Engineering", "Hostel Gate", "Poha", "Vegan", "Breakfast", 48, "07:45 - 08:15 IST", 3500, 4800, ["Kanda Poha", "Sev", "Roasted Peanuts", "Lemon"], 65),
        (113, "MIT Academy of Engineering", "Hostel Gate", "Paratha Combo", "Vegetarian", "Breakfast", 33, "08:30 - 09:00 IST", 6000, 7500, ["2 Aloo Parathas", "Curd", "Mango Pickle"], 150),
        (114, "MIT Academy of Engineering", "Campus Collection Point", "Egg Rice", "Non-Vegetarian", "Dinner", 27, "20:15 - 20:45 IST", 7500, 9000, ["2-Egg Fried Rice", "Schezwan Chutney", "Spring Onion"], 210),
        (115, "MIT Academy of Engineering", "Hostel Gate", "Dal Khichdi", "Jain", "Dinner", 22, "19:30 - 20:00 IST", 6500, 7800, ["Jain Moong Dal Khichdi", "Curd", "Roasted Papad"], 180),
        (116, "MIT Academy of Engineering", "Main Gate", "Veg Pulao", "Vegetarian", "Lunch", 26, "13:30 - 14:00 IST", 6500, 8000, ["Peas & Veg Pulao", "Boondi Raita", "Pickle"], 260),
        (117, "MIT Academy of Engineering", "Campus Collection Point", "Sandwich Combo", "Vegetarian", "Breakfast", 35, "09:00 - 09:30 IST", 6000, 7500, ["Grilled Cheese Veg Sandwich", "Masala Fries", "Ketchup"], 130),
        (118, "MIT Academy of Engineering", "Main Gate", "South Indian Breakfast", "Vegan", "Breakfast", 44, "08:15 - 08:45 IST", 5500, 7000, ["2 Idlis", "1 Mini Uttapam", "Sambar & 2 Chutneys"], 90),
        (119, "MIT Academy of Engineering", "Hostel Gate", "North Indian Dinner", "Vegetarian", "Dinner", 58, "19:45 - 20:15 IST", 8000, 9500, ["3 Tandoori Rotis", "Chana Masala", "Jeera Rice", "Salad"], 75),
        (120, "MIT Academy of Engineering", "Hostel Gate", "Jain Meal Combo", "Jain", "Lunch", 19, "12:30 - 13:00 IST", 7500, 9000, ["3 Phulkas", "Jain Paneer Sabzi", "Yellow Dal", "Rice"], 170),
        (121, "MIT Academy of Engineering", "Hostel Gate", "Maharaja Veg Thali (Late Slot)", "Vegetarian", "Dinner", 64, "20:30 - 21:00 IST", 7800, 8800, ["3 Rotis", "Kadai Paneer", "Dal Makhani", "Rice", "Sweet"], 145),
        (122, "MIT Academy of Engineering", "Campus Collection Point", "Chicken Biryani (Jumbo)", "Non-Vegetarian", "Lunch", 47, "13:15 - 13:45 IST", 10500, 12500, ["450g Chicken Biryani", "Boiled Egg", "Raita", "Salan"], 200),
        (123, "MIT Academy of Engineering", "Main Gate", "Paneer Thali (Express)", "Vegetarian", "Lunch", 32, "12:45 - 13:15 IST", 7800, 9200, ["2 Rotis", "Shahi Paneer", "Dal", "Rice"], 115),
        (124, "MIT Academy of Engineering", "Hostel Gate", "Pav Bhaji (Extra Butter)", "Vegetarian", "Dinner", 38, "20:00 - 20:30 IST", 6800, 8200, ["3 Butter Pav", "Bhaji", "Masala Onion"], 190),
        (125, "MIT Academy of Engineering", "Main Gate", "Rajma Chawal (Homestyle)", "Vegan", "Dinner", 25, "19:15 - 19:45 IST", 6000, 7500, ["Homestyle Rajma", "Steamed Rice", "Kachumber"], 230),
        (126, "MIT Academy of Engineering", "Hostel Gate", "Chole Bhature (Weekend Special)", "Vegetarian", "Breakfast", 54, "09:15 - 09:45 IST", 7200, 8600, ["2 Bhature", "Amritsari Chole", "Lassi Cup"], 105),
        (127, "MIT Academy of Engineering", "Campus Collection Point", "Egg Rice & Manchurian", "Non-Vegetarian", "Dinner", 40, "20:15 - 20:45 IST", 8000, 9500, ["Egg Fried Rice", "4 Veg Manchurian Balls", "Chilli Sauce"], 165),
        (128, "MIT Academy of Engineering", "Main Gate", "Dal Khichdi (Comfort Bowl)", "Vegetarian", "Lunch", 21, "13:00 - 13:30 IST", 6200, 7600, ["Ghee Tadka Khichdi", "Curd", "Papad"], 250),
        (129, "MIT Academy of Engineering", "Hostel Gate", "Paratha Combo (Double)", "Vegetarian", "Dinner", 49, "19:30 - 20:00 IST", 6500, 8000, ["2 Paneer Parathas", "Dal", "Curd"], 80),
        (130, "MIT Academy of Engineering", "Campus Collection Point", "Jain Meal Combo (Dinner)", "Jain", "Dinner", 16, "19:00 - 19:30 IST", 7800, 9200, ["3 Rotis", "Jain Dal Fry", "Jeera Rice", "Salad"], 135),
    ]

    clusters: list[AnonymizedDemandCluster] = []
    for (
        cid,
        campus,
        cp,
        title,
        diet,
        meal_window,
        count,
        window_str,
        min_paise,
        max_paise,
        items,
        closes_in_mins,
    ) in specs:
        closes_at = (now_ist + timedelta(minutes=closes_in_mins)).isoformat()
        clusters.append(
            AnonymizedDemandCluster(
                demand_cluster_id=cid,
                campus_name=campus,
                collection_point_name=cp,
                meal_title=title,
                dietary_tag=diet,
                meal_window=meal_window,
                participant_count=count,
                requested_quantity=count,
                target_window=f"{today_str} • {window_str}",
                delivery_slot_label=window_str,
                min_budget_paise=min_paise,
                max_budget_paise=max_paise,
                suggested_budget_band_paise=f"{min_paise}-{max_paise}",
                required_items=items,
                closes_at=closes_at,
                is_demo=True,
            )
        )
    return clusters
