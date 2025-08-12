import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { TABLES } from '../../../lib/constants';
import { Pharmacy, Prescription, PharmacyInventory } from '../../../types/database';
import { Spinner, InlineSpinner } from '../../common';
import { supabase, handleSupabaseError } from '../../../lib/supabase';

// Pharmacy Integration Component (enhanced from your original placeholder)
const PharmacyIntegration: React.FC = () => {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('prescriptions');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreatePharmacyForm, setShowCreatePharmacyForm] = useState(false);
  const [showInventoryForm, setShowInventoryForm] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  
  const [newPharmacy, setNewPharmacy] = useState({
    name: '',
    license_number: '',
    address: '',
    phone: '',
    email: '',
    status: 'active' as 'active' | 'inactive'
  });

  const [newInventoryItem, setNewInventoryItem] = useState({
    medication_name: '',
    batch_number: '',
    expiry_date: '',
    quantity: 0,
    price: 0,
    manufacturer: ''
  });

  // Real-time data for pharmacy-related entities
  const { data: pharmacies, loading: pharmaciesLoading, refetch: refetchPharmacies } = useRealTimeData('pharmacies');
  const { data: prescriptions, loading: prescriptionsLoading, refetch: refetchPrescriptions } = useRealTimeData(TABLES.PRESCRIPTIONS);
  const { data: patients } = useRealTimeData(TABLES.PATIENTS);
  const { data: doctors } = useRealTimeData('doctors');

  // Common medications for quick selection
  const commonMedications = [
    'Paracetamol', 'Ibuprofen', 'Amoxicillin', 'Metformin', 'Aspirin',
    'Omeprazole', 'Atorvastatin', 'Amlodipine', 'Losartan', 'Ciprofloxacin',
    'Azithromycin', 'Dexamethasone', 'Insulin', 'Salbutamol', 'Pantoprazole'
  ];

  // Filter prescriptions based on search and status
  const filteredPrescriptions = prescriptions.filter((prescription: Prescription) => {
    const matchesSearch = searchTerm === '' || 
      prescription.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prescription.medications?.some(med => med.name.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || prescription.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Filter pharmacies based on search
  const filteredPharmacies = pharmacies.filter((pharmacy: Pharmacy) => {
    return searchTerm === '' || 
      pharmacy.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pharmacy.address?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Get patient name
  const getPatientName = (patientId: string) => {
    const patient = patients.find(p => p.user_id === patientId);
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient';
  };

  // Get doctor name
  const getDoctorName = (doctorId: string) => {
    const doctor = doctors.find(d => d.user_id === doctorId);
    return doctor ? `Dr. ${doctor.user_id}` : 'Unknown Doctor';
  };

  // Get status badge styling
  const getStatusBadge = (status: string) => {
    const statusStyles = {
      pending: 'bg-yellow-100 text-yellow-800',
      dispensed: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800'
    };
    return statusStyles[status as keyof typeof statusStyles] || 'bg-gray-100 text-gray-800';
  };

  // Handle create pharmacy
  const handleCreatePharmacy = async () => {
    try {
      const { name, license_number, address, phone, email, status } = newPharmacy;
      if (!name || !license_number || !address || !phone) {
        alert('Please provide pharmacy name, license number, address and phone');
        return;
      }
      const pharmacyData: any = {
        name,
        license_number,
        address: address ? { full_address: address } : null,
        phone,
        email: email || null,
        is_active: status === 'active',
        created_at: new Date().toISOString(),
        inventory: [],
      };
      const { error } = await supabase
        .from('pharmacy_integrations')
        .insert([pharmacyData]);
      if (error) throw error;
      setShowCreatePharmacyForm(false);
      setNewPharmacy({
        name: '',
        license_number: '',
        address: '',
        phone: '',
        email: '',
        status: 'active',
      });
      refetchPharmacies();
    } catch (error: any) {
      console.error('Error creating pharmacy:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Handle add inventory item
  const handleAddInventoryItem = async () => {
    try {
      if (!selectedPharmacy) {
        alert('Please select a pharmacy to add inventory to');
        return;
      }
      const {
        medication_name,
        batch_number,
        expiry_date,
        quantity,
        price,
        manufacturer,
      } = newInventoryItem;
      if (!medication_name || !batch_number || !expiry_date) {
        alert('Please provide medication name, batch number and expiry date');
        return;
      }
      // Fetch existing inventory
      const { data: pharmacyData, error: fetchError } = await supabase
        .from('pharmacy_integrations')
        .select('inventory')
        .eq('id', selectedPharmacy.id)
        .single();
      if (fetchError) throw fetchError;
      const currentInventory = pharmacyData?.inventory || [];
      const updatedInventory = [
        ...currentInventory,
        {
          medication_name,
          batch_number,
          expiry_date,
          quantity,
          price,
          manufacturer,
          id: Date.now().toString(),
        },
      ];
      const { error: updateError } = await supabase
        .from('pharmacy_integrations')
        .update({ inventory: updatedInventory })
        .eq('id', selectedPharmacy.id);
      if (updateError) throw updateError;
      setShowInventoryForm(false);
      setNewInventoryItem({
        medication_name: '',
        batch_number: '',
        expiry_date: '',
        quantity: 0,
        price: 0,
        manufacturer: '',
      });
      refetchPharmacies();
    } catch (error: any) {
      console.error('Error adding inventory item:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Handle prescription status update
  const handlePrescriptionStatusUpdate = async (prescriptionId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('prescriptions')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', prescriptionId);
      if (error) throw error;
      refetchPrescriptions();
    } catch (error: any) {
      console.error('Error updating prescription:', error);
      alert(handleSupabaseError(error));
    }
  };

  if (pharmaciesLoading || prescriptionsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading pharmacy data..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <span className="mr-3">💊</span>
              Pharmacy Integration
            </h1>
            <p className="text-gray-600 mt-1">
              Prescription fulfillment and inventory management
            </p>
          </div>
          
          {(profile?.role === 'admin' || profile?.role === 'doctor' || profile?.role === 'nurse') && (
            <button
              onClick={() => setShowCreatePharmacyForm(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              + Add Pharmacy
            </button>
          )}
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="text-2xl font-bold text-blue-600">{pharmacies.length}</div>
          <div className="text-sm text-gray-600">Registered Pharmacies</div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="text-2xl font-bold text-green-600">{prescriptions.length}</div>
          <div className="text-sm text-gray-600">Total Prescriptions</div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="text-2xl font-bold text-yellow-600">
            {prescriptions.filter((p: Prescription) => p.status === 'pending').length}
          </div>
          <div className="text-sm text-gray-600">Pending Fulfillment</div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="text-2xl font-bold text-purple-600">
            {prescriptions.filter((p: Prescription) => p.status === 'completed').length}
          </div>
          <div className="text-sm text-gray-600">Completed Orders</div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-md mb-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
            <button
              onClick={() => setActiveTab('prescriptions')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'prescriptions'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📋 Prescriptions
            </button>
            <button
              onClick={() => setActiveTab('pharmacies')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'pharmacies'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              🏪 Pharmacies
            </button>
            <button
              onClick={() => setActiveTab('inventory')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'inventory'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📦 Inventory
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              {activeTab === 'prescriptions' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Filter by Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="dispensed">Dispensed</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  activeTab === 'prescriptions' 
                    ? "Search prescriptions..." 
                    : "Search pharmacies..."
                }
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'prescriptions' && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {filteredPrescriptions.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📋</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Prescriptions Found</h3>
              <p className="text-gray-600">No prescriptions match your current filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Prescription ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Patient
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Doctor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Medications
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPrescriptions.map((prescription: Prescription) => (
                    <tr key={prescription.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {prescription.id?.slice(0, 8)}...
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(prescription.created_at).toLocaleDateString('en-IN')}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {getPatientName(prescription.patient_id)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {getDoctorName(prescription.doctor_id)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {prescription.medications?.slice(0, 2).map((med, index) => (
                            <div key={index} className="mb-1">
                              <span className="font-medium">{med.name}</span>
                              <span className="text-gray-500 ml-2">({med.dosage})</span>
                            </div>
                          ))}
                          {prescription.medications && prescription.medications.length > 2 && (
                            <div className="text-gray-500 text-xs">
                              +{prescription.medications.length - 2} more
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(prescription.status)}`}>
                          {prescription.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {prescription.status === 'pending' && (
                            <button
                              onClick={() => handlePrescriptionStatusUpdate(prescription.id, 'dispensed')}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              Dispense
                            </button>
                          )}
                          {prescription.status === 'dispensed' && (
                            <button
                              onClick={() => handlePrescriptionStatusUpdate(prescription.id, 'completed')}
                              className="text-green-600 hover:text-green-900"
                            >
                              Complete
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedPrescription(prescription)}
                            className="text-gray-600 hover:text-gray-900"
                          >
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'pharmacies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPharmacies.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <div className="text-6xl mb-4">🏪</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Pharmacies Found</h3>
              <p className="text-gray-600 mb-4">No pharmacies have been registered yet.</p>
              {(profile?.role === 'admin' || profile?.role === 'doctor' || profile?.role === 'nurse') && (
                <button
                  onClick={() => setShowCreatePharmacyForm(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  Add First Pharmacy
                </button>
              )}
            </div>
          ) : (
            filteredPharmacies.map((pharmacy: Pharmacy) => (
              <div key={pharmacy.id} className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">{pharmacy.name}</h3>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      pharmacy.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {pharmacy.status.toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-600">
                    <p className="flex items-center">
                      <span className="mr-2">📜</span>
                      License: {pharmacy.license_number}
                    </p>
                    <p className="flex items-center">
                      <span className="mr-2">📍</span>
                      {pharmacy.address}
                    </p>
                    <p className="flex items-center">
                      <span className="mr-2">📞</span>
                      {pharmacy.phone}
                    </p>
                    <p className="flex items-center">
                      <span className="mr-2">📧</span>
                      {pharmacy.email}
                    </p>
                    <p className="flex items-center">
                      <span className="mr-2">📦</span>
                      {pharmacy.inventory?.length || 0} items in stock
                    </p>
                  </div>

                  <div className="mt-4 flex justify-between">
                    <button
                      onClick={() => {
                        setSelectedPharmacy(pharmacy);
                        setActiveTab('inventory');
                      }}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      View Inventory
                    </button>
                    <button className="text-green-600 hover:text-green-800 text-sm font-medium">
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">
                Inventory Management
                {selectedPharmacy && ` - ${selectedPharmacy.name}`}
              </h3>
              {selectedPharmacy && (
                <button
                  onClick={() => setShowInventoryForm(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  + Add Medication
                </button>
              )}
            </div>
          </div>

          {!selectedPharmacy ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📦</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a Pharmacy</h3>
              <p className="text-gray-600">Choose a pharmacy from the Pharmacies tab to view its inventory.</p>
            </div>
          ) : selectedPharmacy.inventory?.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📦</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Inventory Items</h3>
              <p className="text-gray-600 mb-4">This pharmacy has no medications in stock.</p>
              <button
                onClick={() => setShowInventoryForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Add First Medication
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Medication
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Batch Number
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Expiry Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Manufacturer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {selectedPharmacy.inventory?.map((item: PharmacyInventory, index: number) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {item.medication_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{item.batch_number}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {item.quantity}
                          {item.quantity < 10 && (
                            <span className="ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                              Low Stock
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">₹{item.price}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {new Date(item.expiry_date).toLocaleDateString('en-IN')}
                          {new Date(item.expiry_date) < new Date() && (
                            <span className="ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                              Expired
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{item.manufacturer}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button className="text-blue-600 hover:text-blue-900 mr-3">
                          Edit
                        </button>
                        <button className="text-red-600 hover:text-red-900">
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create Pharmacy Modal */}
      {showCreatePharmacyForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Add New Pharmacy
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pharmacy Name *
                  </label>
                  <input
                    type="text"
                    value={newPharmacy.name}
                    onChange={(e) => setNewPharmacy({...newPharmacy, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    License Number *
                  </label>
                  <input
                    type="text"
                    value={newPharmacy.license_number}
                    onChange={(e) => setNewPharmacy({...newPharmacy, license_number: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={newPharmacy.phone}
                    onChange={(e) => setNewPharmacy({...newPharmacy, phone: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={newPharmacy.email}
                    onChange={(e) => setNewPharmacy({...newPharmacy, email: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address *
                  </label>
                  <textarea
                    value={newPharmacy.address}
                    onChange={(e) => setNewPharmacy({...newPharmacy, address: e.target.value})}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreatePharmacyForm(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreatePharmacy}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Add Pharmacy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Inventory Item Modal */}
      {showInventoryForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Add Medication to Inventory
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Medication Name *
                  </label>
                  <select
                    value={newInventoryItem.medication_name}
                    onChange={(e) => setNewInventoryItem({...newInventoryItem, medication_name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Medication</option>
                    {commonMedications.map((med) => (
                      <option key={med} value={med}>{med}</option>
                    ))}
                    <option value="other">Other (Custom)</option>
                  </select>
                  {newInventoryItem.medication_name === 'other' && (
                    <input
                      type="text"
                      placeholder="Enter custom medication name"
                      onChange={(e) => setNewInventoryItem({...newInventoryItem, medication_name: e.target.value})}
                      className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Batch Number *
                  </label>
                  <input
                    type="text"
                    value={newInventoryItem.batch_number}
                    onChange={(e) => setNewInventoryItem({...newInventoryItem, batch_number: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    value={newInventoryItem.quantity}
                    onChange={(e) => setNewInventoryItem({...newInventoryItem, quantity: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={newInventoryItem.price}
                    onChange={(e) => setNewInventoryItem({...newInventoryItem, price: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expiry Date *
                  </label>
                  <input
                    type="date"
                    value={newInventoryItem.expiry_date}
                    onChange={(e) => setNewInventoryItem({...newInventoryItem, expiry_date: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Manufacturer *
                  </label>
                  <input
                    type="text"
                    value={newInventoryItem.manufacturer}
                    onChange={(e) => setNewInventoryItem({...newInventoryItem, manufacturer: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowInventoryForm(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddInventoryItem}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Add to Inventory
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Prescription Details Modal */}
      {selectedPrescription && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium text-gray-900">
                  Prescription Details - {selectedPrescription.id?.slice(0, 8)}...
                </h3>
                <button
                  onClick={() => setSelectedPrescription(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Patient Information</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>Patient:</strong> {getPatientName(selectedPrescription.patient_id)}</p>
                      <p><strong>Doctor:</strong> {getDoctorName(selectedPrescription.doctor_id)}</p>
                      <p><strong>Date:</strong> {new Date(selectedPrescription.created_at).toLocaleDateString('en-IN')}</p>
                      <p><strong>Status:</strong> 
                        <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(selectedPrescription.status)}`}>
                          {selectedPrescription.status.toUpperCase()}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Diagnosis</h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
                      {selectedPrescription.diagnosis || 'No diagnosis provided'}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Instructions</h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
                      {selectedPrescription.instructions || 'No special instructions'}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Medications</h4>
                    <div className="space-y-3">
                      {selectedPrescription.medications?.map((med, index) => (
                        <div key={index} className="border border-gray-200 rounded-md p-3">
                          <div className="font-medium text-gray-900">{med.name}</div>
                          <div className="text-sm text-gray-600 mt-1">
                            <p><strong>Dosage:</strong> {med.dosage}</p>
                            <p><strong>Frequency:</strong> {med.frequency}</p>
                            <p><strong>Duration:</strong> {med.duration}</p>
                            {med.instructions && (
                              <p><strong>Instructions:</strong> {med.instructions}</p>
                            )}
                            {med.drug_interactions && med.drug_interactions.length > 0 && (
                              <div className="mt-2">
                                <p className="text-red-600 font-medium">⚠️ Drug Interactions:</p>
                                <ul className="text-red-600 text-xs mt-1">
                                  {med.drug_interactions.map((interaction, idx) => (
                                    <li key={idx}>• {interaction}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setSelectedPrescription(null)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Close
                </button>
                {selectedPrescription.status === 'pending' && (
                  <button
                    onClick={() => {
                      handlePrescriptionStatusUpdate(selectedPrescription.id, 'dispensed');
                      setSelectedPrescription(null);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Mark as Dispensed
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PharmacyIntegration;