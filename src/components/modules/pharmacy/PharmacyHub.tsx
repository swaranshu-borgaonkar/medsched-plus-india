import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase, handleSupabaseError } from '../../../lib/supabase';
import { TABLES } from '../../../lib/constants';
import { Button, Badge, Card, CardHeader, CardTitle, CardContent, Input } from '../../ui';
import { ResponsiveContainer, ResponsiveGrid } from '../../ui';
import { InlineSpinner } from '../../common';
import { formatCurrency } from '../../../lib/utils';
import { formatDistanceToNow, format } from 'date-fns';
import {
  Pill,
  Store,
  ShoppingCart,
  Package,
  Clock,
  MapPin,
  Phone,
  Search,
  Filter,
  Plus,
  Minus,
  Star,
  Truck,
  CheckCircle,
  AlertCircle,
  Calendar,
  CreditCard,
  Heart,
  Info,
  ExternalLink,
  QrCode,
  FileText,
  User,
  Shield,
  X
} from 'lucide-react';

interface Prescription {
  id: string;
  appointment_id: string;
  doctor_id: string;
  patient_id: string;
  medications: Medication[];
  diagnosis: string;
  instructions: string;
  digital_signature?: string;
  pharmacy_id?: string;
  status: 'pending' | 'dispensed' | 'completed' | 'cancelled';
  created_at: string;
  dispensed_at?: string;
  doctor_name?: string;
  patient_name?: string;
}

interface Medication {
  id?: string;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
  price?: number;
  generic_name?: string;
  manufacturer?: string;
  batch_number?: string;
  expiry_date?: string;
  quantity_prescribed?: number;
  quantity_available?: number;
  in_stock?: boolean;
}

interface Pharmacy {
  id: string;
  name: string;
  license_number: string;
  address: string;
  phone: string;
  email: string;
  rating?: number;
  delivery_available: boolean;
  operating_hours: string;
  distance?: string;
  estimated_delivery?: string;
  status: 'active' | 'inactive';
}

interface Order {
  id: string;
  prescription_id: string;
  pharmacy_id: string;
  patient_id: string;
  items: OrderItem[];
  total_amount: number;
  delivery_type: 'pickup' | 'delivery';
  delivery_address?: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'dispatched' | 'delivered' | 'cancelled';
  estimated_delivery?: string;
  tracking_id?: string;
  created_at: string;
  updated_at: string;
}

interface OrderItem {
  medication_id: string;
  name: string;
  quantity: number;
  price: number;
  generic_alternative?: string;
}

const PharmacyHub: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('prescriptions');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);
  const [deliveryType, setDeliveryType] = useState<'pickup' | 'delivery'>('pickup');
  const [loading, setLoading] = useState(false);

  // Fetch data based on user role
  const prescriptionFilters = profile?.role === 'patient' 
    ? { patient_id: profile.user_id }
    : profile?.role === 'doctor'
    ? { doctor_id: profile.user_id }
    : {};

  const {
    data: prescriptions,
    loading: prescriptionsLoading,
    refetch: refetchPrescriptions
  } = useRealTimeData('prescriptions', prescriptionFilters);

  const {
    data: pharmacies,
    loading: pharmaciesLoading
  } = useRealTimeData('pharmacy_integrations');

  const {
    data: orders,
    loading: ordersLoading,
    refetch: refetchOrders
  } = useRealTimeData('prescription_fulfillment', 
    profile?.role === 'patient' ? { patient_id: profile.user_id } : {}
  );

  // Sample data for demonstration
  const sampleMedications: Medication[] = [
    {
      id: '1',
      name: 'Paracetamol 500mg',
      generic_name: 'Acetaminophen',
      dosage: '500mg',
      frequency: 'Twice daily',
      duration: '5 days',
      instructions: 'Take after meals',
      price: 25,
      manufacturer: 'Cipla Ltd',
      quantity_available: 100,
      in_stock: true,
      expiry_date: '2025-12-31'
    },
    {
      id: '2',
      name: 'Amoxicillin 250mg',
      generic_name: 'Amoxicillin',
      dosage: '250mg',
      frequency: 'Three times daily',
      duration: '7 days',
      instructions: 'Complete the full course',
      price: 120,
      manufacturer: 'Sun Pharma',
      quantity_available: 50,
      in_stock: true,
      expiry_date: '2025-08-15'
    },
    {
      id: '3',
      name: 'Metformin 500mg',
      generic_name: 'Metformin HCl',
      dosage: '500mg',
      frequency: 'Once daily',
      duration: '30 days',
      instructions: 'Take with breakfast',
      price: 85,
      manufacturer: 'Dr. Reddy\'s',
      quantity_available: 0,
      in_stock: false,
      expiry_date: '2025-06-20'
    }
  ];

  // Sample prescriptions for demonstration
  const samplePrescriptions: Prescription[] = [
    {
      id: 'rx_001',
      appointment_id: 'apt_001',
      doctor_id: 'doc_001',
      patient_id: profile?.user_id || 'patient_001',
      medications: sampleMedications.filter(med => med.in_stock), // Only in-stock medications
      diagnosis: 'Common Cold and Fever',
      instructions: 'Complete the course as prescribed. Take plenty of rest.',
      digital_signature: 'Dr. Rajesh Kumar, MBBS',
      status: 'pending',
      created_at: new Date().toISOString(),
      doctor_name: 'Dr. Rajesh Kumar',
      patient_name: 'John Doe'
    },
    {
      id: 'rx_002', 
      appointment_id: 'apt_002',
      doctor_id: 'doc_002',
      patient_id: profile?.user_id || 'patient_001',
      medications: [sampleMedications[0]], // Just Paracetamol
      diagnosis: 'Headache and Body Pain',
      instructions: 'Take medication after meals. Avoid alcohol.',
      digital_signature: 'Dr. Priya Sharma, MD',
      status: 'pending',
      created_at: new Date(Date.now() - 86400000).toISOString(), // Yesterday
      doctor_name: 'Dr. Priya Sharma',
      patient_name: 'John Doe'
    }
  ];

  const samplePharmacies: Pharmacy[] = [
    {
      id: '1',
      name: 'Apollo Pharmacy',
      license_number: 'AP-2024-001',
      address: 'MG Road, Bangalore, Karnataka 560001',
      phone: '+91 80 4567 8900',
      email: 'bangalore@apollopharmacy.in',
      rating: 4.5,
      delivery_available: true,
      operating_hours: '8:00 AM - 10:00 PM',
      distance: '2.3 km',
      estimated_delivery: '30-45 mins',
      status: 'active'
    },
    {
      id: '2',
      name: 'MedPlus Health Services',
      license_number: 'MP-2024-002',
      address: 'Koramangala, Bangalore, Karnataka 560034',
      phone: '+91 80 3456 7890',
      email: 'koramangala@medplusmart.com',
      rating: 4.2,
      delivery_available: true,
      operating_hours: '9:00 AM - 9:00 PM',
      distance: '1.8 km',
      estimated_delivery: '25-40 mins',
      status: 'active'
    },
    {
      id: '3',
      name: 'Wellness Forever',
      license_number: 'WF-2024-003',
      address: 'HSR Layout, Bangalore, Karnataka 560102',
      phone: '+91 80 2345 6789',
      email: 'hsr@wellnessforever.com',
      rating: 4.0,
      delivery_available: false,
      operating_hours: '8:30 AM - 9:30 PM',
      distance: '3.5 km',
      estimated_delivery: null,
      status: 'active'
    }
  ];

  const addToCart = (medication: Medication, quantity: number = 1) => {
    console.log('Adding to cart:', medication); // Debug log
    
    if (!medication.in_stock) {
      alert('This medication is currently out of stock');
      return;
    }
    
    const medicationId = medication.id || `med_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    setCart(prev => {
      const existingItem = prev.find(item => item.medication_id === medicationId);
      if (existingItem) {
        alert(`Updated quantity for ${medication.name} in cart`);
        return prev.map(item =>
          item.medication_id === medicationId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      } else {
        const newItem = {
          medication_id: medicationId,
          name: medication.name,
          quantity,
          price: medication.price || 0,
          generic_alternative: medication.generic_name
        };
        console.log('Adding new item to cart:', newItem); // Debug log
        alert(`✅ ${medication.name} added to cart successfully!`);
        return [...prev, newItem];
      }
    });
  };

  const removeFromCart = (medicationId: string) => {
    setCart(prev => prev.filter(item => item.medication_id !== medicationId));
  };

  const updateCartQuantity = (medicationId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(medicationId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.medication_id === medicationId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const getTotalAmount = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const placeOrder = async () => {
    if (!selectedPharmacy || cart.length === 0) {
      alert('Please select a pharmacy and add items to cart');
      return;
    }

    try {
      setLoading(true);
      const orderData = {
        prescription_id: selectedPrescription?.id,
        pharmacy_id: selectedPharmacy.id,
        patient_id: profile?.user_id,
        items: cart,
        total_amount: getTotalAmount(),
        delivery_type: deliveryType,
        delivery_address: deliveryType === 'delivery' ? profile?.address : null,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('prescription_fulfillment')
        .insert([orderData]);

      if (error) throw error;

      setCart([]);
      setSelectedPrescription(null);
      refetchOrders();
      alert('Order placed successfully!');
    } catch (error) {
      console.error('Error placing order:', error);
      alert(handleSupabaseError(error as Error));
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      preparing: 'bg-purple-100 text-purple-800',
      ready: 'bg-green-100 text-green-800',
      dispatched: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-emerald-100 text-emerald-800',
      cancelled: 'bg-red-100 text-red-800',
      dispensed: 'bg-green-100 text-green-800',
      completed: 'bg-emerald-100 text-emerald-800'
    };

    return (
      <Badge className={`${variants[status as keyof typeof variants]} text-xs font-medium px-2 py-1`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  // Use sample data if no real prescriptions are available
  const availablePrescriptions = prescriptions.length > 0 ? prescriptions : samplePrescriptions;
  
  const filteredPrescriptions = availablePrescriptions.filter((prescription: Prescription) =>
    prescription.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prescription.doctor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prescription.medications?.some(med => 
      med.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  if (prescriptionsLoading || pharmaciesLoading || ordersLoading) {
    return (
      <ResponsiveContainer>
        <InlineSpinner text="Loading pharmacy data..." />
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer>
      <div className="mb-8">
        <div className="flex items-center">
          <Store className="w-8 h-8 mr-3 text-blue-600" />
          <h1 className={`text-3xl font-bold ${
            actualTheme === 'dark' 
              ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
              : 'text-gray-900'
          }`}>
            Pharmacy Integration
          </h1>
        </div>
        <p className={`mt-2 ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Manage prescriptions, find pharmacies, and track orders</p>
      </div>

      {/* Quick Stats */}
      <ResponsiveGrid cols={{ default: 2, md: 4 }} className="mb-8">
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-blue-900/40 to-cyan-900/40 border-blue-600' 
            : 'bg-gradient-to-br from-blue-50 to-cyan-100 border-blue-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-blue-100' : 'text-blue-900'
              }`}>{prescriptions.length}</div>
              <div className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-blue-200' : 'text-blue-700'
              }`}>Prescriptions</div>
            </div>
            <FileText className={`w-8 h-8 ${
              actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'
            }`} />
          </div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border-emerald-600' 
            : 'bg-gradient-to-br from-emerald-50 to-teal-100 border-emerald-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-emerald-100' : 'text-emerald-900'
              }`}>{samplePharmacies.length}</div>
              <div className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-emerald-200' : 'text-emerald-700'
              }`}>Pharmacies</div>
            </div>
            <Store className={`w-8 h-8 ${
              actualTheme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'
            }`} />
          </div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-r from-purple-900/50 to-pink-900/50 border-purple-700' 
            : 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-purple-100' : 'text-purple-900'
              }`}>{orders.length}</div>
              <div className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-purple-200' : 'text-purple-700'
              }`}>Orders</div>
            </div>
            <Package className={`w-8 h-8 ${
              actualTheme === 'dark' ? 'text-purple-400' : 'text-purple-600'
            }`} />
          </div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-orange-900/40 to-red-900/40 border-orange-600' 
            : 'bg-gradient-to-br from-orange-50 to-red-100 border-orange-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-orange-100' : 'text-orange-900'
              }`}>{cart.length}</div>
              <div className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-orange-200' : 'text-orange-700'
              }`}>Cart Items</div>
            </div>
            <ShoppingCart className={`w-8 h-8 ${
              actualTheme === 'dark' ? 'text-orange-400' : 'text-orange-600'
            }`} />
          </div>
        </div>
      </ResponsiveGrid>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-200">
        {[
          { id: 'prescriptions', name: 'My Prescriptions', icon: FileText },
          { id: 'pharmacies', name: 'Find Pharmacies', icon: Store },
          { id: 'orders', name: 'My Orders', icon: Package },
          { id: 'medications', name: 'Medication Search', icon: Search }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
              }`}
            >
              <Icon className="w-4 h-4 mr-2" />
              {tab.name}
            </button>
          );
        })}
      </div>

      {/* Search Bar */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Content based on active tab */}
      {activeTab === 'prescriptions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Prescriptions List */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Prescriptions</CardTitle>
            </CardHeader>
            <CardContent>
              {filteredPrescriptions.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h3 className={`text-lg font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>No Prescriptions</h3>
                  <p className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>No prescriptions found matching your search.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPrescriptions.map((prescription: Prescription) => (
                    <div
                      key={prescription.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                        selectedPrescription?.id === prescription.id
                          ? actualTheme === 'dark'
                            ? 'border-blue-400 bg-blue-900/30'
                            : 'border-blue-500 bg-blue-50'
                          : actualTheme === 'dark'
                            ? 'border-gray-600'
                            : 'border-gray-200'
                      }`}
                      onClick={() => setSelectedPrescription(prescription)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{prescription.diagnosis}</h4>
                          <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Dr. {prescription.doctor_name || 'Unknown'}</p>
                        </div>
                        {getStatusBadge(prescription.status)}
                      </div>
                      <p className={`text-xs mb-2 ${actualTheme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                        {format(new Date(prescription.created_at), 'MMM dd, yyyy')}
                      </p>
                      <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {prescription.medications?.length || 0} medication(s)
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Prescription Details */}
          <Card>
            <CardHeader>
              <CardTitle>Prescription Details</CardTitle>
            </CardHeader>
            <CardContent>
              {selectedPrescription ? (
                <div className="space-y-4">
                  <div>
                    <h4 className={`font-medium mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Diagnosis</h4>
                    <p className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>{selectedPrescription.diagnosis}</p>
                  </div>
                  
                  <div>
                    <h4 className={`font-medium mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Instructions</h4>
                    <p className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>{selectedPrescription.instructions}</p>
                  </div>

                  <div>
                    <h4 className={`font-medium mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Medications</h4>
                    <div className="space-y-3">
                      {(selectedPrescription.medications || sampleMedications).map((medication, index) => (
                        <div key={index} className={`p-3 rounded-lg ${
                          actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                        }`}>
                          <div className="flex justify-between items-start mb-2">
                            <h5 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{medication.name}</h5>
                            <Button
                              size="sm"
                              onClick={() => addToCart(medication)}
                              disabled={!medication.in_stock}
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Add to Cart
                            </Button>
                          </div>
                          <div className={`text-sm space-y-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                            <p><strong>Dosage:</strong> {medication.dosage}</p>
                            <p><strong>Frequency:</strong> {medication.frequency}</p>
                            <p><strong>Duration:</strong> {medication.duration}</p>
                            {medication.instructions && (
                              <p><strong>Instructions:</strong> {medication.instructions}</p>
                            )}
                            {medication.price && (
                              <p><strong>Price:</strong> {formatCurrency(medication.price)}</p>
                            )}
                            {!medication.in_stock && (
                              <p className={`font-medium ${actualTheme === 'dark' ? 'text-red-400' : 'text-red-600'}`}>Out of Stock</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {selectedPrescription.status === 'pending' && (
                    <Button 
                      className="w-full"
                      onClick={() => setActiveTab('pharmacies')}
                    >
                      Find Pharmacy to Fulfill
                    </Button>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h3 className={`text-lg font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Select a Prescription</h3>
                  <p className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Choose a prescription from the list to view details.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'pharmacies' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pharmacies List */}
          <div className="lg:col-span-2">
            <ResponsiveGrid cols={{ default: 1, md: 2 }}>
              {samplePharmacies.map((pharmacy) => (
                <Card key={pharmacy.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{pharmacy.name}</h3>
                        <div className="flex items-center mt-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < Math.floor(pharmacy.rating || 0)
                                  ? 'text-yellow-400 fill-current'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                          <span className="ml-2 text-sm text-gray-600">
                            {pharmacy.rating?.toFixed(1)}
                          </span>
                        </div>
                      </div>
                      <Badge className={`${
                        pharmacy.status === 'active' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {pharmacy.status}
                      </Badge>
                    </div>

                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-2" />
                        {pharmacy.address}
                      </div>
                      <div className="flex items-center">
                        <Phone className="w-4 h-4 mr-2" />
                        {pharmacy.phone}
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2" />
                        {pharmacy.operating_hours}
                      </div>
                      {pharmacy.delivery_available && (
                        <div className="flex items-center">
                          <Truck className="w-4 h-4 mr-2" />
                          Delivery: {pharmacy.estimated_delivery}
                        </div>
                      )}
                    </div>

                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => setSelectedPharmacy(pharmacy)}
                        variant={selectedPharmacy?.id === pharmacy.id ? 'default' : 'outline'}
                      >
                        {selectedPharmacy?.id === pharmacy.id ? 'Selected' : 'Select'}
                      </Button>
                      <Button size="sm" variant="outline">
                        <ExternalLink className="w-3 h-3 mr-1" />
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </ResponsiveGrid>
          </div>

          {/* Shopping Cart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <ShoppingCart className="w-5 h-5 mr-2" />
                Cart ({cart.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {cart.length === 0 ? (
                <div className="text-center py-8">
                  <ShoppingCart className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Empty Cart</h3>
                  <p className="text-gray-600">Add medications from prescriptions to get started.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div key={item.medication_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{item.name}</h4>
                        <p className="text-sm text-gray-600">{formatCurrency(item.price)} each</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateCartQuantity(item.medication_id, item.quantity - 1)}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateCartQuantity(item.medication_id, item.quantity + 1)}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => removeFromCart(item.medication_id)}
                          className="text-red-600"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center mb-4">
                      <span className="font-medium">Total:</span>
                      <span className="text-xl font-bold text-blue-600">
                        {formatCurrency(getTotalAmount())}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Delivery Option
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => setDeliveryType('pickup')}
                            className={`p-2 text-sm rounded-lg border transition-colors ${
                              deliveryType === 'pickup'
                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            Pickup
                          </button>
                          <button
                            onClick={() => setDeliveryType('delivery')}
                            className={`p-2 text-sm rounded-lg border transition-colors ${
                              deliveryType === 'delivery'
                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            Delivery
                          </button>
                        </div>
                      </div>

                      {selectedPharmacy && (
                        <div className="p-3 bg-blue-50 rounded-lg">
                          <h4 className="font-medium text-blue-900 mb-1">Selected Pharmacy</h4>
                          <p className="text-sm text-blue-700">{selectedPharmacy.name}</p>
                        </div>
                      )}

                      <Button
                        className="w-full"
                        onClick={placeOrder}
                        disabled={loading || !selectedPharmacy}
                      >
                        {loading ? (
                          <>
                            <InlineSpinner size="sm" className="mr-2" />
                            Placing Order...
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-4 h-4 mr-2" />
                            Place Order
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-6">
          {orders.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Package className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Orders Yet</h3>
                <p className="text-gray-600 mb-4">You haven't placed any pharmacy orders yet.</p>
                <Button onClick={() => setActiveTab('prescriptions')}>
                  Browse Prescriptions
                </Button>
              </CardContent>
            </Card>
          ) : (
            orders.map((order: Order) => (
              <Card key={order.id}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        Order #{order.id.slice(0, 8)}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {format(new Date(order.created_at), 'MMM dd, yyyy - hh:mm a')}
                      </p>
                    </div>
                    {getStatusBadge(order.status)}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Items</h4>
                      <div className="space-y-1">
                        {order.items.map((item, index) => (
                          <div key={index} className="text-sm text-gray-600">
                            {item.name} × {item.quantity}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Delivery</h4>
                      <p className="text-sm text-gray-600 capitalize">{order.delivery_type}</p>
                      {order.estimated_delivery && (
                        <p className="text-sm text-gray-600">{order.estimated_delivery}</p>
                      )}
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Total</h4>
                      <p className="text-lg font-bold text-blue-600">
                        {formatCurrency(order.total_amount)}
                      </p>
                    </div>
                  </div>

                  {order.tracking_id && (
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div>
                        <h4 className="font-medium text-blue-900">Tracking ID</h4>
                        <p className="text-blue-700">{order.tracking_id}</p>
                      </div>
                      <Button size="sm" variant="outline">
                        <Truck className="w-3 h-3 mr-1" />
                        Track Order
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === 'medications' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Medication Database</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveGrid cols={{ default: 1, md: 2, lg: 3 }}>
                {sampleMedications.map((medication) => (
                  <Card key={medication.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">{medication.name}</h3>
                          <p className="text-sm text-gray-600">{medication.generic_name}</p>
                        </div>
                        <Badge className={`${
                          medication.in_stock 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {medication.in_stock ? 'In Stock' : 'Out of Stock'}
                        </Badge>
                      </div>

                      <div className="space-y-2 text-sm text-gray-600 mb-4">
                        <div className="flex justify-between">
                          <span>Manufacturer:</span>
                          <span>{medication.manufacturer}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Price:</span>
                          <span className="font-medium">{formatCurrency(medication.price || 0)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Available:</span>
                          <span>{medication.quantity_available} units</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Expiry:</span>
                          <span>{medication.expiry_date}</span>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => addToCart(medication)}
                        disabled={!medication.in_stock}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Add to Cart
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </ResponsiveGrid>
            </CardContent>
          </Card>
        </div>
      )}
    </ResponsiveContainer>
  );
};

export default PharmacyHub;