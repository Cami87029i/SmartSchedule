from flask import Flask, request, jsonify, send_from_directory
from werkzeug.security import generate_password_hash, check_password_hash
import database
import os

app = Flask(__name__, static_folder='.', static_url_path='')

# Initialize Database
database.init_db()

@app.route('/')
def index():
    return app.send_static_file('index.html')

# API Routes

@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')

    if not name or not email or not password:
        return jsonify({'error': 'Missing data'}), 400

    password_hash = generate_password_hash(password)
    user_id = database.create_user(name, email, password_hash)

    if user_id is None:
        return jsonify({'error': 'Email already exists'}), 400

    return jsonify({'message': 'User registered successfully', 'id': user_id}), 201

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'error': 'Missing data'}), 400

    user = database.get_user_by_email(email)

    if user and check_password_hash(user['password_hash'], password):
        return jsonify({
            'message': 'Login successful',
            'user': {
                'id': user['id'],
                'name': user['name'],
                'email': user['email']
            }
        }), 200
    else:
        return jsonify({'error': 'Invalid email or password'}), 401

@app.route('/api/users', methods=['GET'])
def get_users():
    users = database.get_all_users()
    return jsonify(users), 200

@app.route('/api/users/<int:user_id>', methods=['PUT'])
def update_user(user_id):
    data = request.get_json()
    name = data.get('name')
    email = data.get('email')

    if not name or not email:
        return jsonify({'error': 'Missing data'}), 400

    success = database.update_user(user_id, name, email)
    if success:
        return jsonify({'message': 'User updated successfully'}), 200
    else:
        return jsonify({'error': 'Update failed or email already exists'}), 400

@app.route('/api/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    database.delete_user(user_id)
    return jsonify({'message': 'User deleted successfully'}), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
