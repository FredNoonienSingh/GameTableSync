from .auth import auth_bp
from .account import account_bp
from .events import events_bp
from .armylists import armylists_bp
from .games import games_bp
from .admin import admin_bp
from .tournaments import tournaments_bp
from .club import clubs_bp
from .sanity import sanity_bp
from .catalog import catalog_bp
from .bot import bot_bp
from .contact import contact_bp
from .announcements import announcements_bp
from .blog import blog_bp
from .campaigns import campaigns_bp
from .comments import comments_bp
from .leagues import leagues_bp
from .bug_reports import bug_reports_bp


def register_blueprints(app):
    app.register_blueprint(auth_bp)
    app.register_blueprint(account_bp)
    app.register_blueprint(events_bp)
    app.register_blueprint(armylists_bp)
    app.register_blueprint(games_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(tournaments_bp)
    app.register_blueprint(clubs_bp)
    app.register_blueprint(sanity_bp)
    app.register_blueprint(catalog_bp)
    app.register_blueprint(bot_bp)
    app.register_blueprint(contact_bp)
    app.register_blueprint(announcements_bp)
    app.register_blueprint(blog_bp)
    app.register_blueprint(campaigns_bp)
    app.register_blueprint(comments_bp)
    app.register_blueprint(leagues_bp)
    app.register_blueprint(bug_reports_bp)