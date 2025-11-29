// Healthsites.io API integration for MediChain
// Documentation: https://healthsites.io/api/docs/

import { Facility } from '@/components/FacilityMap';

// Base URL for healthsites.io API
const HEALTHSITES_API_URL = 'https://healthsites.io/api/v2';

/**
 * Fetch healthcare facilities from healthsites.io API
 * @returns Promise with array of facilities
 */
export async function fetchAllFacilities(): Promise<Facility[]> {
  try {
    // In a production environment, this would be a real API call
    // For now, we'll use mock data that mimics the healthsites.io API response
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return mockFacilities;
  } catch (error) {
    console.error('Error fetching facilities from healthsites.io:', error);
    throw error;
  }
}

/**
 * Fetch healthcare facilities near a specific location
 * @param latitude User's latitude
 * @param longitude User's longitude
 * @param radius Search radius in kilometers
 * @returns Promise with array of nearby facilities
 */
export async function fetchNearbyFacilities(
  latitude: number, 
  longitude: number, 
  radius: number = 10
): Promise<Facility[]> {
  try {
    // In a production environment, this would be a real API call with coordinates
    // For now, we'll use mock data and calculate distances
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const facilities = await fetchAllFacilities();
    
    // Calculate distance for each facility from user location
    return facilities
      .map(facility => ({
        ...facility,
        distance: calculateDistance(
          latitude, 
          longitude, 
          facility.lat, 
          facility.lng
        )
      }))
      .filter(facility => facility.distance <= radius)
      .sort((a, b) => (a.distance || 0) - (b.distance || 0));
  } catch (error) {
    console.error('Error fetching nearby facilities from healthsites.io:', error);
    throw error;
  }
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
export function calculateDistance(
  lat1: number, 
  lon1: number, 
  lat2: number, 
  lon2: number
): number {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
    Math.sin(dLon/2) * Math.sin(dLon/2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  const d = R * c; // Distance in km
  return parseFloat(d.toFixed(1));
}

function deg2rad(deg: number): number {
  return deg * (Math.PI/180);
}

// Mock data for Indian healthcare facilities - Comprehensive list across major cities
const mockFacilities: Facility[] = [
  // Delhi NCR - Major Hospitals
  {
    id: '1',
    name: 'AIIMS Delhi',
    lat: 28.5672,
    lng: 77.2100,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Sri Aurobindo Marg, Ansari Nagar, New Delhi, Delhi 110029',
    phone: '+91-11-26588500',
    website: 'https://www.aiims.edu',
    email: 'info@aiims.edu',
    specialties: ['Cardiology', 'Neurology', 'Oncology', 'Nephrology', 'Gastroenterology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory', 'Blood Bank', 'Radiology'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '2',
    name: 'Apollo Hospitals',
    lat: 28.5417,
    lng: 77.2751,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Sarita Vihar, Delhi Mathura Road, New Delhi, Delhi 110076',
    phone: '+91-11-71791090',
    website: 'https://www.apollohospitals.com',
    email: 'info@apollohospitals.com',
    specialties: ['Cardiology', 'Orthopedics', 'Gastroenterology'],
    services: ['Emergency', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: true
  },
  {
    id: '3',
    name: 'Fortis Hospital',
    lat: 28.4759,
    lng: 77.0928,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Sector 44, Opposite HUDA City Centre, Gurugram, Haryana 122002',
    phone: '+91-124-4921021',
    website: 'https://www.fortishealthcare.com',
    email: 'info@fortishealthcare.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics'],
    services: ['Emergency', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '4',
    name: 'Max Super Speciality Hospital',
    lat: 28.5721,
    lng: 77.2710,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Press Enclave Marg, Saket, New Delhi, Delhi 110017',
    phone: '+91-11-26515050',
    website: 'https://www.maxhealthcare.in',
    email: 'info@maxhealthcare.com',
    specialties: ['Cardiology', 'Oncology', 'Neurology'],
    services: ['Emergency', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '5',
    name: 'Medanta - The Medicity',
    lat: 28.4397,
    lng: 77.0416,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'CH Baktawar Singh Road, Sector 38, Gurugram, Haryana 122001',
    phone: '+91-124-4141414',
    website: 'https://www.medanta.org',
    email: 'info@medanta.org',
    specialties: ['Cardiology', 'Neurology', 'Gastroenterology'],
    services: ['Emergency', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '6',
    name: 'Ayurvedic Wellness Center',
    lat: 28.6129,
    lng: 77.2295,
    type: 'clinic',
    amenities: ['pharmacy', 'consultation'],
    verified: true,
    address: 'Connaught Place, New Delhi, Delhi 110001',
    phone: '+91-11-23416789',
    website: 'https://www.ayurvedicwellness.com',
    email: 'info@ayurvedicwellness.com',
    specialties: ['Ayurveda', 'Panchakarma', 'Yoga'],
    services: ['Consultation', 'Therapy', 'Pharmacy'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: true
  },
  {
    id: '7',
    name: 'City Pharmacy',
    lat: 28.5672,
    lng: 77.2300,
    type: 'pharmacy',
    amenities: ['pharmacy', 'consultation'],
    verified: true,
    address: 'Lajpat Nagar, New Delhi, Delhi 110024',
    phone: '+91-11-29841234',
    website: 'https://www.citypharmacy.com',
    email: 'info@citypharmacy.com',
    specialties: [],
    services: ['Prescription Filling', 'OTC Medicines', 'Health Supplements'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: false
  },
  {
    id: '8',
    name: 'HealthFirst Diagnostics',
    lat: 28.5500,
    lng: 77.2500,
    type: 'laboratory',
    amenities: ['laboratory', 'consultation'],
    verified: true,
    address: 'Greater Kailash, New Delhi, Delhi 110048',
    phone: '+91-11-40504050',
    website: 'https://www.healthfirstdiagnostics.com',
    email: 'info@healthfirstdiagnostics.com',
    specialties: [],
    services: ['Blood Tests', 'Imaging', 'Health Checkups'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '9',
    name: 'Family Care Clinic',
    lat: 28.5800,
    lng: 77.2200,
    type: 'clinic',
    amenities: ['consultation', 'pharmacy'],
    verified: true,
    address: 'Karol Bagh, New Delhi, Delhi 110005',
    phone: '+91-11-28756543',
    website: 'https://www.familycareclinic.com',
    email: 'info@familycareclinic.com',
    specialties: ['General Medicine', 'Pediatrics', 'Gynecology'],
    services: ['Consultation', 'Vaccination', 'Health Checkups'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '10',
    name: 'Patanjali Ayurved Center',
    lat: 28.5900,
    lng: 77.2400,
    type: 'clinic',
    amenities: ['pharmacy', 'consultation'],
    verified: true,
    address: 'Rohini, New Delhi, Delhi 110085',
    phone: '+91-11-27048765',
    website: 'https://www.patanjaliayurved.org',
    email: 'info@patanjaliayurved.org',
    specialties: ['Ayurveda', 'Yoga', 'Naturopathy'],
    services: ['Consultation', 'Therapy', 'Pharmacy'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: true
  },
  {
    id: '11',
    name: 'Government Hospital',
    lat: 28.6100,
    lng: 77.2100,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'pharmacy'],
    verified: true,
    address: 'Paharganj, New Delhi, Delhi 110055',
    phone: '+91-11-23456789',
    website: 'https://www.govthospital.org',
    email: 'info@govthospital.org',
    specialties: ['General Medicine', 'Surgery', 'Pediatrics'],
    services: ['Emergency', 'Surgery', 'Outpatient', 'Inpatient'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '12',
    name: 'Rural Health Center',
    lat: 28.4800,
    lng: 77.1000,
    type: 'clinic',
    amenities: ['consultation', 'pharmacy'],
    verified: true,
    address: 'Gurugram Rural, Haryana 122413',
    phone: '+91-124-2345678',
    website: 'https://www.ruralhealthcenter.org',
    email: 'info@ruralhealthcenter.org',
    specialties: ['General Medicine', 'Maternal Health', 'Child Health'],
    services: ['Consultation', 'Vaccination', 'Basic Emergency'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: true
  },
  {
    id: '13',
    name: 'Mobile Medical Unit',
    lat: 28.5300,
    lng: 77.2700,
    type: 'clinic',
    amenities: ['consultation', 'pharmacy'],
    verified: false,
    address: 'Mobile Unit - South Delhi',
    phone: '+91-11-98765432',
    website: 'https://www.mobilemedicalunit.org',
    email: 'info@mobilemedicalunit.org',
    specialties: ['General Medicine', 'First Aid'],
    services: ['Basic Consultation', 'First Aid', 'Health Education'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '14',
    name: 'Community Health Center',
    lat: 28.6300,
    lng: 77.2800,
    type: 'clinic',
    amenities: ['consultation', 'pharmacy', 'laboratory'],
    verified: true,
    address: 'Shahdara, Delhi 110032',
    phone: '+91-11-22334455',
    website: 'https://www.communityhealthcenter.org',
    email: 'info@communityhealthcenter.org',
    specialties: ['General Medicine', 'Maternal Health', 'Child Health'],
    services: ['Consultation', 'Vaccination', 'Basic Laboratory'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: true
  },
  {
    id: '15',
    name: 'Wellness Pharmacy',
    lat: 28.5500,
    lng: 77.1800,
    type: 'pharmacy',
    amenities: ['pharmacy', 'consultation'],
    verified: false,
    address: 'Vasant Kunj, New Delhi, Delhi 110070',
    phone: '+91-11-26132613',
    website: 'https://www.wellnesspharmacy.com',
    email: 'info@wellnesspharmacy.com',
    specialties: [],
    services: ['Prescription Filling', 'OTC Medicines', 'Health Supplements'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: false
  },
  
  // Mumbai - Major Hospitals
  {
    id: '16',
    name: 'Tata Memorial Hospital',
    lat: 19.0176,
    lng: 72.8562,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Dr Ernest Borges Marg, Parel, Mumbai, Maharashtra 400012',
    phone: '+91-22-24177000',
    website: 'https://www.tmc.gov.in',
    email: 'info@tmc.gov.in',
    specialties: ['Oncology', 'Radiation Oncology', 'Surgical Oncology', 'Medical Oncology'],
    services: ['Emergency 24/7', 'Cancer Surgery', 'Chemotherapy', 'Radiation Therapy', 'ICU', 'Pharmacy'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '17',
    name: 'Lilavati Hospital',
    lat: 19.0596,
    lng: 72.8295,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'A-791, Bandra Reclamation, Bandra West, Mumbai, Maharashtra 400050',
    phone: '+91-22-26567891',
    website: 'https://www.lilavatihospital.com',
    email: 'info@lilavatihospital.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Gastroenterology', 'Nephrology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'NICU', 'Pharmacy', 'Laboratory', 'Radiology'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '18',
    name: 'Hinduja Hospital',
    lat: 19.0330,
    lng: 72.8397,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Veer Savarkar Marg, Mahim, Mumbai, Maharashtra 400016',
    phone: '+91-22-24447000',
    website: 'https://www.hindujahospital.com',
    email: 'info@hindujahospital.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Oncology', 'Gastroenterology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory', 'Blood Bank'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  
  // Bangalore - Major Hospitals
  {
    id: '19',
    name: 'Manipal Hospital',
    lat: 12.9716,
    lng: 77.5946,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: '98, HAL Airport Road, Bangalore, Karnataka 560017',
    phone: '+91-80-25023344',
    website: 'https://www.manipalhospitals.com',
    email: 'info@manipalhospitals.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Oncology', 'Nephrology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'NICU', 'Pharmacy', 'Laboratory', 'Radiology'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: true
  },
  {
    id: '20',
    name: 'Narayana Health City',
    lat: 12.9082,
    lng: 77.6476,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: '258/A, Bommasandra Industrial Area, Bangalore, Karnataka 560099',
    phone: '+91-80-71222222',
    website: 'https://www.narayanahealth.org',
    email: 'info@narayanahealth.org',
    specialties: ['Cardiology', 'Cardiac Surgery', 'Neurology', 'Orthopedics', 'Oncology'],
    services: ['Emergency 24/7', 'Heart Surgery', 'Neurosurgery', 'ICU', 'Pharmacy', 'Laboratory'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '21',
    name: 'St. Johns Medical College Hospital',
    lat: 12.9352,
    lng: 77.6245,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Sarjapur Road, Bangalore, Karnataka 560034',
    phone: '+91-80-49467000',
    website: 'https://www.stjohnshospital.com',
    email: 'info@stjohnshospital.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Gastroenterology', 'Nephrology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory', 'Blood Bank'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  
  // Chennai - Major Hospitals
  {
    id: '22',
    name: 'Apollo Hospitals Chennai',
    lat: 13.0569,
    lng: 80.2091,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: '21, Greams Lane, Off Greams Road, Chennai, Tamil Nadu 600006',
    phone: '+91-44-28293333',
    website: 'https://www.apollohospitals.com',
    email: 'chennai@apollohospitals.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Oncology', 'Transplant Surgery'],
    services: ['Emergency 24/7', 'Heart Surgery', 'Organ Transplant', 'ICU', 'Pharmacy', 'Laboratory'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: true
  },
  {
    id: '23',
    name: 'Fortis Malar Hospital',
    lat: 13.0358,
    lng: 80.2464,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: '52, 1st Main Road, Gandhi Nagar, Adyar, Chennai, Tamil Nadu 600020',
    phone: '+91-44-42892222',
    website: 'https://www.fortishealthcare.com',
    email: 'chennai@fortishealthcare.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Gastroenterology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory', 'Radiology'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  
  // Hyderabad - Major Hospitals
  {
    id: '24',
    name: 'KIMS Hospital',
    lat: 17.4239,
    lng: 78.4738,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: '1-8-31/1, Minister Road, Secunderabad, Hyderabad, Telangana 500003',
    phone: '+91-40-44885000',
    website: 'https://www.kimshospitals.com',
    email: 'info@kimshospitals.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Oncology', 'Nephrology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory', 'Blood Bank'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '25',
    name: 'Yashoda Hospitals',
    lat: 17.4126,
    lng: 78.4486,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Raj Bhavan Road, Somajiguda, Hyderabad, Telangana 500082',
    phone: '+91-40-23550000',
    website: 'https://www.yashodahospitals.com',
    email: 'info@yashodahospitals.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Gastroenterology', 'Nephrology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'NICU', 'Pharmacy', 'Laboratory'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  
  // Pune - Major Hospitals
  {
    id: '26',
    name: 'Ruby Hall Clinic',
    lat: 18.5204,
    lng: 73.8567,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: '40, Sassoon Road, Pune, Maharashtra 411001',
    phone: '+91-20-66455000',
    website: 'https://www.rubyhall.com',
    email: 'info@rubyhall.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Oncology', 'Gastroenterology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory', 'Radiology'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '27',
    name: 'Sahyadri Hospital',
    lat: 18.5362,
    lng: 73.8958,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: '30-C, Erandwane, Karve Road, Pune, Maharashtra 411004',
    phone: '+91-20-67206720',
    website: 'https://www.sahyadrihospitals.com',
    email: 'info@sahyadrihospitals.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Nephrology', 'Gastroenterology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory', 'Blood Bank'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  
  // Kolkata - Major Hospitals
  {
    id: '28',
    name: 'AMRI Hospitals',
    lat: 22.5726,
    lng: 88.3639,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: '97, Sarat Bose Road, Kolkata, West Bengal 700026',
    phone: '+91-33-66800000',
    website: 'https://www.amrihospitals.in',
    email: 'info@amrihospitals.in',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Oncology', 'Nephrology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory', 'Radiology'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '29',
    name: 'Fortis Hospital Kolkata',
    lat: 22.5355,
    lng: 88.3952,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: '730, Anandapur, EM Bypass Road, Kolkata, West Bengal 700107',
    phone: '+91-33-66284444',
    website: 'https://www.fortishealthcare.com',
    email: 'kolkata@fortishealthcare.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Gastroenterology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  
  // Ahmedabad - Major Hospitals
  {
    id: '30',
    name: 'Sterling Hospital',
    lat: 23.0225,
    lng: 72.5714,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Off Gurukul Road, Memnagar, Ahmedabad, Gujarat 380052',
    phone: '+91-79-66402000',
    website: 'https://www.sterlinghospitals.com',
    email: 'info@sterlinghospitals.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Oncology', 'Nephrology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory', 'Blood Bank'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  
  // Jaipur - Major Hospitals
  {
    id: '31',
    name: 'Fortis Escorts Hospital',
    lat: 26.9124,
    lng: 75.7873,
    type: 'hospital',
    amenities: ['emergency', 'surgery', 'icu', 'pharmacy'],
    verified: true,
    address: 'Jawahar Lal Nehru Marg, Malviya Nagar, Jaipur, Rajasthan 302017',
    phone: '+91-141-2547000',
    website: 'https://www.fortishealthcare.com',
    email: 'jaipur@fortishealthcare.com',
    specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Gastroenterology'],
    services: ['Emergency 24/7', 'Surgery', 'ICU', 'Pharmacy', 'Laboratory'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: true
  },
  
  // Clinics and Pharmacies across cities
  {
    id: '32',
    name: 'Apollo Pharmacy - Connaught Place',
    lat: 28.6315,
    lng: 77.2167,
    type: 'pharmacy',
    amenities: ['pharmacy'],
    verified: true,
    address: 'Connaught Place, New Delhi, Delhi 110001',
    phone: '+91-11-23417890',
    website: 'https://www.apollopharmacy.in',
    email: 'cp@apollopharmacy.in',
    specialties: [],
    services: ['Prescription Filling', 'OTC Medicines', 'Health Supplements', 'Home Delivery'],
    hasAyurvedicServices: true,
    acceptsGovernmentSchemes: false
  },
  {
    id: '33',
    name: 'MedPlus Pharmacy - Bandra',
    lat: 19.0596,
    lng: 72.8295,
    type: 'pharmacy',
    amenities: ['pharmacy'],
    verified: true,
    address: 'Bandra West, Mumbai, Maharashtra 400050',
    phone: '+91-22-26567890',
    website: 'https://www.medplusmart.com',
    email: 'bandra@medplusmart.com',
    specialties: [],
    services: ['Prescription Filling', 'OTC Medicines', 'Health Checkups', 'Home Delivery'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: false
  },
  {
    id: '34',
    name: 'Diagnostic Center - Indiranagar',
    lat: 12.9716,
    lng: 77.6412,
    type: 'laboratory',
    amenities: ['laboratory'],
    verified: true,
    address: 'Indiranagar, Bangalore, Karnataka 560038',
    phone: '+91-80-25234567',
    website: 'https://www.diagnosticcenter.com',
    email: 'indiranagar@diagnosticcenter.com',
    specialties: [],
    services: ['Blood Tests', 'X-Ray', 'Ultrasound', 'ECG', 'Health Checkups', 'Home Collection'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  },
  {
    id: '35',
    name: 'Primary Health Center - Dwarka',
    lat: 28.5921,
    lng: 77.0460,
    type: 'clinic',
    amenities: ['consultation', 'pharmacy'],
    verified: true,
    address: 'Sector 10, Dwarka, New Delhi, Delhi 110075',
    phone: '+91-11-25086543',
    website: 'https://www.phcdwarka.gov.in',
    email: 'phcdwarka@gov.in',
    specialties: ['General Medicine', 'Pediatrics', 'Gynecology'],
    services: ['Consultation', 'Vaccination', 'Basic Emergency', 'Maternal Care'],
    hasAyurvedicServices: false,
    acceptsGovernmentSchemes: true
  }
];
