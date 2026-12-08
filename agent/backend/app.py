from app import app
from app.api.routes import api

app.register_blueprint(api)

if __name__ == '__main__':
    app.run(debug=True, port=8083)