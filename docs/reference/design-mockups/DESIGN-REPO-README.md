# Rent_A_Basa (ভাড়া) – Rental Tracker & Agreement Web Design

> High-fidelity interactive UI design and prototype for the **Rental Tracker and Agreement** system (Software Development Project - SDP-4).

---

## 📌 Project Overview
**Rent_A_Basa (ভাড়া)** is a digital platform designed for tenants and landlords in Bangladesh. It simplifies the entire tenancy lifecycle by maintaining tamper-evident, mutually agreed digital records covering:
- Property discovery & listings
- Bilingual tenancy agreements (Bangla & English)
- Move-in/move-out condition logs with timestamped photos
- Rent and utility payment tracking
- Community forum and tenant/landlord profiles

---

## 🖥️ Screen Modules
This repository contains the interactive design components:

1. **[Landing Page](Landing%20page-html/Main.dc.html)** (`Landing page-html/Main.dc.html`) — Overview, value propositions, features, and trust framework.
2. **[Property Listings](Listings-html/Listings.dc.html)** (`Listings-html/Listings.dc.html`) — Search and browse rental homes across Dhaka with filters and rent details.
3. **[Rental Agreement](Agreement-html/Agreement.dc.html)** (`Agreement-html/Agreement.dc.html`) — Multi-step smart lease agreement terms, conditions, and payment schedule.
4. **[Community Forum](Community-html/Community.dc.html)** (`Community-html/Community.dc.html`) — Community discussion board, neighbor connect, and local notices.
5. **[User Profile](Profile-html/Profile.dc.html)** (`Profile-html/Profile.dc.html`) — Verification status, payment history calendar, and tenancy records.

All pages are interlinked via the unified top navigation bar.

---

## 🚀 How to Run Locally

Because these screens use standalone component runtimes and web fonts, serving them through a local HTTP server prevents browser security/CORS restrictions.

### Option 1: One-Click (Windows)
Double-click `start_server.bat` in the project root. It will spin up a local server and open your browser automatically.

### Option 2: Python HTTP Server (Cross-platform)
Run the following in your terminal:
```bash
python -m http.server 8000
```
Then navigate to:
**[http://localhost:8000](http://localhost:8000)**

---

## 📁 Repository Structure
```text
rental_Agreement_Design/
├── index.html                           # Central Portal Hub with visual screen cards
├── start_server.bat                     # Quick launcher script for local viewing
├── .gitignore                           # Standard git ignore file
├── README.md                            # Project documentation
├── Rental_Tracker_Project_Proposal.pdf  # Project proposal document
├── Agreement@2x.png                     # Visual preview of Agreement page
├── Community@2x.png                     # Visual preview of Community page
├── Landing page@2x.png                  # Visual preview of Landing page
├── Listings@2x.png                      # Visual preview of Listings page
├── Profile@2x.png                       # Visual preview of Profile page
├── Agreement-html/                      # Rental Agreement design component & runtime
├── Community-html/                      # Community forum design component & runtime
├── Landing page-html/                   # Landing page design component & runtime
├── Listings-html/                       # Listings design component & runtime
└── Profile-html/                        # Profile design component & runtime
```

---

## 👥 Authors & License
Developed for Software Development Project (SDP-4).
