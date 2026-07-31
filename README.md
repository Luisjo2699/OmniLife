# OmniLife / VidaPro - Integral Control Panel

##  Description
This project resolves the problem of fragmentation in personal organization. It centralizes physical wellness management (nutrition, workout routines, daily step tracking), activity planning with automated alerts (email and Telegram), and strict financial control with multi-currency support adapted to complex economic environments into a single modern, fast, and modular control panel.

## 🛠️ Technologies
* **Frontend:** React 19, TypeScript, and Tailwind CSS v4 for a highly reactive, end-to-end typed interface oriented towards a fluid user experience.
* **Backend:** Python with FastAPI and SQLAlchemy under a strict modular layer architecture (`routers`, `models`, `schemas`).
* **Database:** PostgreSQL (Code-First) for advanced relational modeling with integrity constraints, native timezone controls, and cascade relations.

## Installation and Usage

### Clone the repository
   ```bash
   git clone [https://github.com/Luisjo2699/omnilife.git](https://github.com/Luisjo2699/omnilife.git)
   ```

Navigate to the server folder and create a virtual environment:
    ```bash
    cd backend
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
    ```
    
   ```bash
   pip install -r requirements.txt
   ```
   1. Configure your environment variables (PostgreSQL connection and alert credentials) in a .env file.

   2. Run the FastAPI development server:
   ```bash
   uvicorn main:app --reload
   ```
### Setup and run the Frontend
1. Open another terminal, navigate to the client folder, and install dependencies:

   ``` Bash
   cd frontend
   npm install
   ```
1.  Start the application in development mode:
   
   ```Bash
   npm run dev
   ```
Open your browser at the provided local URL (usually http://localhost:5173) to interact with the complete system.
   
