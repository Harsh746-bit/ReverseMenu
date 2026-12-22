"""Assign existing trips by cumulative meal offsets without reusing a shared code."""

from alembic import op

revision = "20261221_0005"
down_revision = "20261221_0004"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
 WITH trips AS (
   SELECT id,batch_id,quantity,status,created_at,
          sum(quantity) OVER (PARTITION BY batch_id ORDER BY sequence) AS stop
   FROM delivery_trips
 ), meals AS (
   SELECT id,batch_id,quantity,
          sum(quantity) OVER (PARTITION BY batch_id ORDER BY id) AS stop
   FROM orders
 )
 INSERT INTO order_parcels(trip_id,order_id,quantity,attempts,collected_at)
 SELECT t.id,m.id,least(t.stop,m.stop)-greatest(t.stop-t.quantity,m.stop-m.quantity),
        0,CASE WHEN t.status='DELIVERED' THEN coalesce(
          (SELECT max(h.created_at) FROM order_status_history h
           WHERE h.order_id=m.id AND h.status='DELIVERED'),t.created_at) END
 FROM trips t JOIN meals m ON t.batch_id=m.batch_id
 AND t.stop>m.stop-m.quantity AND m.stop>t.stop-t.quantity
 ON CONFLICT (trip_id,order_id) DO NOTHING
 """)
    # Riders already on campus can immediately renew to issue private codes.
    op.execute("""
 UPDATE delivery_trips t SET expires=now(),code=NULL
 FROM restaurant_offers o WHERE o.id=t.batch_id AND o.scenario IS NULL
 AND t.status='ARRIVED_AT_CAMPUS' AND t.code IS NOT NULL
 """)


def downgrade():
    # Retain assignments. The preceding schema revision owns the table.
    pass
