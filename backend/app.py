from flask import Flask, jsonify, request
#importing the necessary flask modules
# Flask - main class for creating the application
#jsonify - converts Python data into JSON (for frontend)
#request - to handle incoming data (like form submissions or JSON)

app = Flask(__name__)
#create the flask application instance
# "__name__" helps Flask know where to look forresources like templates and static files

expenses = []
#list to store expense data in-memory
#Each expense will be a dictionary like:
#{"title": "Lunch", "amount": 250}
#to be replaced with a database in a real application


# HOME ROUTE
@app.route('/')
def home():
    return jsonify({"message": "Welcome to the SmartTrack API!"})
#A route defines what happens when someone visits a certain URL
#this home route is just a welcome message as JSON


# GET EXPENSES ROUTE
@app.route('api/expenses', methods=['GET'])  
def get_expenses():
    return jsonify(expenses)
#This route sends all saved expenses to the frontend.
# Method: GET means "fetch data"
# It returns the expenses list as JSON


# ADD EXPENSE ROUTE
@app.route('/api/expenses', methods=['POST'])
def add_expense():
    data = request.get_json()
    #get JSON data sent from the frontend

    expenses.append(data)
    #add the new expense to the expenses list

    return jsonify({"message": "Expense added successfully!"}), 201
    #return a success message + HTTP status code 201(created)


    if __name__ == '__main__':
        app.run(debug=True)

        """
        This ensures the app runs only when this file is executed directly,
        not when imported as a module in another file.
        debug=True means:
        -auto reload the server when you change the code
        -show detailed error messages in the browser
        """