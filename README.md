# MediChain - Decentralized Healthcare Records Management System

A secure and transparent healthcare records management system built on the Avalanche blockchain, featuring AI-powered health analysis, insurance management, and comprehensive patient care coordination.

## 🌟 Features

### 🏥 **Multi-Role Dashboard**
- **Patient Portal**: Personal health records, appointments, insurance management
- **Hospital Dashboard**: Patient management, record creation, appointment scheduling
- **Pharmacy Portal**: Prescription management and medication tracking
- **Access Control**: Role-based permissions and secure data sharing

### 🔐 **Blockchain Security**
- **Avalanche Network**: Fast, low-cost transactions on Fuji testnet
- **Smart Contracts**: Immutable health records and access control
- **MetaMask Integration**: Secure wallet-based authentication
- **Decentralized Storage**: Patient data ownership and privacy

### 🤖 **AI-Powered Health Tools**
- **Health Advisor**: AI consultations using OpenAI, Google Gemini, and Hugging Face
- **Symptom Analyzer**: Intelligent symptom assessment and recommendations
- **Medical Image Analysis**: AI-powered diagnostic imaging analysis
- **Voice Prescriptions**: Speech-to-text prescription recording

### 📱 **Digital Health Features**
- **Aadhar Scanner**: OCR-based identity verification using Tesseract.js
- **Digital Twin**: Personalized health modeling and predictions
- **Health Analytics**: Comprehensive health data visualization
- **Facility Finder**: Interactive map with nearby healthcare facilities

### 💊 **Healthcare Management**
- **Insurance Integration**: Policy management and claims processing
- **Appointment Scheduling**: Multi-provider booking system
- **Prescription Tracking**: Digital prescription management
- **Health Records**: Secure, portable medical history

## 🛠️ Technology Stack

### **Frontend**
- **Next.js 14.0.3** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Framer Motion** - Smooth animations
- **React Leaflet** - Interactive maps

### **Blockchain**
- **Ethers.js v6** - Ethereum library for Web3 interactions
- **Hardhat** - Smart contract development framework
- **Avalanche Fuji** - Testnet deployment
- **TypeChain** - TypeScript bindings for smart contracts

### **AI & ML**
- **OpenAI GPT** - Advanced language model for health consultations
- **Google Gemini** - Multi-modal AI for health analysis
- **Hugging Face** - Open-source ML models
- **Tesseract.js** - OCR for document scanning

### **Backend & Database**
- **Prisma** - Type-safe database ORM
- **NextAuth.js** - Authentication framework
- **Clerk** - User management and authentication
- **Vercel KV** - Redis-compatible edge database

### **External APIs**
- **Twilio** - SMS and communication services
- **Material-UI** - React component library
- **React Hot Toast** - Notification system

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- MetaMask browser extension
- Git

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/iPranay05/MediChain-decentralized-.git
cd MediChain-decentralized-
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment Setup**
Create a `.env.local` file with the following variables:
```env
# Database
DATABASE_URL="your_database_url"

# Authentication
NEXTAUTH_SECRET="your_nextauth_secret"
NEXTAUTH_URL="http://localhost:3000"

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="your_clerk_publishable_key"
CLERK_SECRET_KEY="your_clerk_secret_key"

# AI Services

GOOGLE_GEMINI_API_KEY="your_gemini_api_key"


# Blockchain
NEXT_PUBLIC_CONTRACT_ADDRESS="your_deployed_contract_address"
PRIVATE_KEY="your_wallet_private_key"

# Communication
TWILIO_ACCOUNT_SID="your_twilio_sid"
TWILIO_AUTH_TOKEN="your_twilio_token"
TWILIO_PHONE_NUMBER="your_twilio_phone"

# Storage
NEXT_PUBLIC_KV_REST_API_URL="your_vercel_kv_url"
NEXT_PUBLIC_KV_REST_API_TOKEN="your_vercel_kv_token"
```

4. **Database Setup**
```bash
npx prisma generate
npx prisma db push
```

5. **Compile Smart Contracts**
```bash
npx hardhat compile
```

6. **Deploy Smart Contracts** (Optional - for development)
```bash
npx hardhat run scripts/deploy.ts --network fuji
```

7. **Start Development Server**
```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to see the application.

## 🏗️ Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── patient/           # Patient portal pages
│   ├── hospital/          # Hospital dashboard pages
│   ├── pharmacy/          # Pharmacy portal pages
│   ├── api/               # API routes
│   └── auth/              # Authentication pages
├── components/            # Reusable React components
├── context/               # React context providers
├── contracts/             # Smart contract ABIs
├── lib/                   # Utility libraries
└── types/                 # TypeScript type definitions

contracts/                 # Solidity smart contracts
├── HealthcareSystem.sol   # Main healthcare contract
└── InsuranceManager.sol   # Insurance management contract

scripts/                   # Deployment scripts
├── deploy.ts             # Main contract deployment
└── deploy-insurance.ts   # Insurance contract deployment
```

## 🔧 Smart Contract Deployment

### Deploy to Avalanche Fuji Testnet

1. **Configure Hardhat**
Update `hardhat.config.ts` with your private key and RPC URL.

2. **Deploy Contracts**
```bash
# Deploy main healthcare contract
npx hardhat run scripts/deploy.ts --network fuji

# Deploy insurance contract
npx hardhat run scripts/deploy-insurance.ts --network fuji
```

3. **Update Environment**
Add the deployed contract addresses to your `.env.local` file.

## 📱 Usage Guide

### **For Patients**
1. Connect MetaMask wallet
2. Register with Aadhar verification
3. Access health records and AI consultations
4. Book appointments and manage insurance
5. Use digital twin for health predictions

### **For Hospitals**
1. Hospital staff authentication
2. Create and manage patient records
3. Schedule appointments and procedures
4. Voice prescription recording
5. Access control management

### **For Pharmacies**
1. Pharmacy portal access
2. Prescription verification
3. Medication dispensing tracking
4. Inventory management

## 🔒 Security Features

- **Blockchain Immutability**: All health records are stored on-chain
- **Access Control**: Role-based permissions for data access
- **Encryption**: Sensitive data encrypted at rest and in transit
- **Wallet Authentication**: MetaMask-based secure login
- **Audit Trail**: Complete transaction history on blockchain

## 🌐 Deployment

### Vercel Deployment
1. Connect GitHub repository to Vercel
2. Configure environment variables
3. Deploy with automatic builds

### Render Deployment
1. Connect repository to Render
2. Set build command: `npm install; npm run build`
3. Configure environment variables
4. Deploy web service

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the GitHub repository
- Contact the development team
- Check the documentation for troubleshooting

## 🔮 Future Roadmap

- [ ] Mobile application development
- [ ] Integration with more AI models
- [ ] Multi-chain blockchain support
- [ ] Advanced analytics dashboard
- [ ] Telemedicine video consultations
- [ ] IoT device integration
- [ ] Machine learning health predictions

---

**MediChain** - Revolutionizing healthcare through blockchain technology and AI innovation.