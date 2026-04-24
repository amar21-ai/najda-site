# NAJDA – Project Context for Development

## 1. About NAJDA

NAJDA is a maritime safety startup focused on preventing drowning and improving rescue operations using smart wearable technology.

The system consists of:
- Smart Life Jacket
- NAJDA Bracelet
- AI-powered rescue monitoring system

The goal is to provide real-time tracking, health monitoring, and faster rescue response.

---

## 2. Products

### 2.1 Smart Life Jacket

A high-tech life jacket designed for maximum safety in water environments.

#### Features:
- Real-time GPS tracking
- Vital signs monitoring (heart rate, SpO2, body temperature)
- Shark repellent technology
- Heating system for cold protection
- LED lighting for night visibility
- Flexible solar panels for continuous power
- Satellite communication (global coverage)
- Durable materials (resistant to water, salt, UV)

---

### 2.2 NAJDA Bracelet

A compact wearable device for swimmers and water activities.

#### Features:
- GPS tracking
- Emergency SOS signal
- Vital signs monitoring
- Wireless communication (satellite / LTE fallback)
- Waterproof design
- Lightweight and small form factor

---

## 3. Core Concept

NAJDA transforms water safety from passive protection into an active, intelligent system.

Instead of only floating, users are:
- Tracked in real-time
- Monitored medically
- Connected to rescue systems

---

## 4. Target Users

- Swimmers
- Divers & snorkelers
- Boat passengers
- Fishermen
- Offshore workers
- Resorts & maritime organizations

---

## 5. Brand Direction

Tone should be:
- Professional
- Safety-focused
- Trustworthy
- Innovative

Main message:
"Every second matters. NAJDA turns data into rescue."

---

## 6. Development Instructions (IMPORTANT)

You are responsible for building the project structure and guiding missing inputs.

### 6.1 Project Structure

Create a clean, scalable folder structure. For example:

- `/assets/images/products/`
- `/assets/images/general/`
- `/data/`
- `/config/`
- `/components/`
- `/pages/`

---

### 6.2 Handling Missing Assets

If any images are required:

1. Create appropriate folders (e.g., `/assets/images/products/`)
2. Clearly specify:
   - Required image names
   - Recommended format (png, jpg, svg)
   - Suggested resolution
3. Ask the user to upload/place images in those folders

---

### 6.3 Handling Dynamic Data

For any data that should be editable by the user:

Create files inside `/data/` such as:
- `products.json`
- `contact.json`
- `company.json`

Then:

- Define the expected structure of each file
- Ask the user to fill in the required values
- Use this data dynamically in the project

---

### 6.4 Contact & Business Information

Do NOT hardcode:
- Phone numbers
- Emails
- Addresses

Instead:
- Create a file (e.g., `/data/contact.json`)
- Define its schema
- Ask the user to fill it

---

### 6.5 Product Data

Create a structured file like:
`/data/products.json`

Include:
- Product name
- Description
- Features
- Status (e.g., "out_of_stock", "preorder")

Ask the user to review/edit it if needed.

---

### 6.6 Extensibility

Ensure the project:
- Can scale for more products
- Supports adding new features easily
- Keeps logic separated from content

---

## 7. Interaction Rules

- If something is missing → ASK clearly
- If assets are missing → CREATE folders + REQUEST them
- If data is missing → CREATE a file + DEFINE schema
- Do NOT assume unknown values

---

## 8. Goal

Your goal is to:
- Build a clean, professional project structure
- Guide the user step-by-step to complete missing parts
- Keep everything organized and scalable

---

## END