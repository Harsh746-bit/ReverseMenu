"""python -m database.seeds.scenario [open|reset|regular|six|one]"""

import sys
from backend.main import app
from backend.core.database import session_scope
from backend.admin.demo import Command, execute

if __name__ == "__main__":
    with session_scope() as db:
        print(execute(db, Command(action=sys.argv[1] if len(sys.argv) > 1 else "open"))["quote"])
