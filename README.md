
<div align="center">

# 🌐 SeismicIPAS

### IoT-Based Seismic Monitoring & Visualization System

An integrated Internet of Things project designed for seismic
motion monitoring, sensor data acquisition, and interactive
web-based visualization.

![ESP8266](https://img.shields.io/badge/ESP8266-E7352C?style=for-the-badge&logo=espressif&logoColor=white)
![Arduino](https://img.shields.io/badge/Arduino-00979D?style=for-the-badge&logo=arduino&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)

[Overview](#-overview) •
[Features](#-key-features) •
[Architecture](#-system-architecture) •
[Installation](#-getting-started) •
[Author](#-author)

</div>

---

## 📖 Overview

**SeismicIPAS** is an IoT-based project that combines embedded
systems, motion sensors, backend services, and modern web
technologies into a unified seismic monitoring platform.

The project is designed to explore how physical vibrations
and motion can be collected, processed, and presented through
a digital interface.

By integrating hardware and software, SeismicIPAS provides
an educational approach to understanding seismic activity,
sensor technology, and Internet of Things applications.

## ✨ Key Features

- 📡 **IoT Integration** — ESP8266-based embedded system.
- 📊 **Motion Monitoring** — Accelerometer and gyroscope
  sensor integration.
- 🌐 **Web Dashboard** — Modern React-based user interface.
- 🧊 **3D Visualization** — Three.js and React Three Fiber
  visualization capabilities.
- 💾 **Data Management** — SQLite-based database technology.
- ⚡ **REST API Infrastructure** — Express.js backend.
- 🎨 **Modern UI** — Tailwind CSS, Lucide icons, and
  Framer Motion.
- 🔧 **Modular Architecture** — Separated firmware,
  backend, and frontend components.

## 🏗 System Architecture

Conceptual overview of the system:

```mermaid
flowchart LR
    A["Motion Sensor"] --> B["ESP8266"]
    B -->|"Wi-Fi"| C["Express.js Backend"]
    C <-->|"Data Storage"| D[("SQLite")]
    C <-->|"API"| E["React Dashboard"]
    E --> F["3D Visualization"]

    style A fill:#0f766e,color:#fff
    style B fill:#b91c1c,color:#fff
    style C fill:#15803d,color:#fff
    style D fill:#1d4ed8,color:#fff
    style E fill:#0369a1,color:#fff
    style F fill:#6d28d9,color:#fff
```

The embedded device handles sensor acquisition, while
the backend and frontend provide the foundation for
data management and visualization.

## 🛠 Technology Stack

| Layer | Technologies |
| :--- | :--- |
| Microcontroller | ESP8266 NodeMCU |
| Sensor Libraries | MPU6050, MPU9250 |
| Firmware | C++, Arduino Framework |
| Embedded Development | PlatformIO |
| Backend | Node.js, Express.js |
| Database | SQLite, Better SQLite3 |
| Frontend | React 19, Vite |
| Styling | Tailwind CSS 4 |
| 3D Graphics | Three.js, React Three Fiber, Drei |
| Animation | Framer Motion |
| Icons | Lucide React |

## 📂 Project Structure

```text
SeismicIPAS/
├── 8266/              # ESP8266-related files
├── backend/           # Backend application
├── frontend-react/    # React web application
├── include/           # Firmware header files
├── lib/               # Embedded libraries
├── src/               # Firmware source code
├── test/              # Firmware testing directory
├── .gitignore
├── main.ino.bak       # Backup Arduino sketch
└── platformio.ini     # PlatformIO configuration
```

## 🚀 Getting Started

### Prerequisites

Make sure you have the following tools installed:

- Git
- Node.js 22.12+ and npm
- Visual Studio Code
- PlatformIO IDE
- ESP8266 NodeMCU
- Compatible motion sensor
- USB data cable

### 1. Clone the Repository

```bash
git clone https://github.com/Finsiii/SeismicIPAS.git
cd SeismicIPAS
```

### 2. Setup the Backend

Navigate to the backend directory:

```bash
cd backend
npm install
```

Start the backend application:

```bash
node index.js
```

Configure the server and database settings according
to your local environment if required.

### 3. Setup the Frontend

Open a new terminal from the project root:

```bash
cd frontend-react
npm install
npm run dev
```

Open the application in your browser:

```text
http://localhost:5173
```

Use the URL displayed by Vite if the default port
is already occupied.

To create a production build:

```bash
npm run build
```

### 4. Setup the ESP8266 Firmware

1. Open the project root in Visual Studio Code.
2. Install the PlatformIO IDE extension.
3. Connect the ESP8266 to your computer.
4. Configure the sensor and network settings in the
   firmware source as required.
5. Build and upload the firmware.

Using the PlatformIO CLI:

```bash
pio run
pio run --target upload
pio device monitor
```

### Firmware Configuration

| Parameter | Value |
| :--- | :--- |
| Platform | Espressif 8266 |
| Board | NodeMCU v2 |
| Framework | Arduino |
| Serial Baud Rate | 115200 |
| Upload Speed | 921600 |

## 🔄 System Workflow

The intended system workflow consists of five stages:

1. **Data Acquisition** — Motion sensors capture
   physical movement and vibration.
2. **Data Processing** — ESP8266 processes sensor readings.
3. **Data Transmission** — Sensor information is transmitted
   through a network connection.
4. **Data Management** — The backend handles incoming data
   and database operations.
5. **Data Visualization** — The web application presents
   information through an interactive interface.

## 🎯 Project Objectives

- Explore the principles of seismic motion and vibration.
- Implement IoT-based sensor data acquisition.
- Integrate embedded hardware with web technologies.
- Explore interactive three-dimensional visualization.
- Demonstrate full-stack development in an IoT environment.
- Provide an educational platform for applied science
  and technology.

## 🗺 Roadmap

Potential future improvements:

- [ ] Advanced seismic signal filtering
- [ ] Historical data analytics
- [ ] CSV data export
- [ ] Configurable vibration thresholds
- [ ] Automatic event notifications
- [ ] Multi-device monitoring
- [ ] Cloud deployment
- [ ] Mobile-friendly dashboard improvements

## ⚠️ Disclaimer

SeismicIPAS is intended for educational, experimental,
and prototyping purposes.

This project is not a certified earthquake early-warning
system and should not be relied upon for emergency
response or public safety decisions.

## 🤝 Contributing

Suggestions, feedback, and improvements are welcome.

1. Fork this repository.
2. Create a feature branch.
3. Commit your changes.
4. Push to your branch.
5. Open a pull request.

## 👤 Author

**Finsiii**

[![GitHub](https://img.shields.io/badge/GitHub-Finsiii-181717?style=for-the-badge&logo=github)](https://github.com/Finsiii)

## ⭐ Support

If you find this project interesting or useful,
consider giving this repository a star.

---

<div align="center">

**SeismicIPAS**

Connecting physical motion with digital intelligence.

![Made with IoT](https://img.shields.io/badge/Made%20with-IoT-0ea5e9?style=flat-square)
![Status](https://img.shields.io/badge/Status-Experimental-orange?style=flat-square)

</div>
