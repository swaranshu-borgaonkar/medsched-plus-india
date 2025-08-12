import React, { useState } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { MedicalEquipment } from '../../../types/database';
import Spinner from '../../common/Spinner';
import NotificationService from '../../../services/notificationService';

/**
 * MedicalEquipment component
 * Allows admins to track hospital equipment and inventory.
 */
const MedicalEquipment: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: equipment, loading, refetch } = useRealTimeData<MedicalEquipment>('medical_equipment');
  const [newEquip, setNewEquip] = useState({
    hospital_id: '',
    name: '',
    category: '',
    quantity: 1,
    status: 'available',
    maintenance_schedule: '',
    purchase_date: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateEquipment = async () => {
    try {
      if (!newEquip.hospital_id || !newEquip.name) {
        throw new Error('Hospital and equipment name are required');
      }
      const insertData = {
        hospital_id: newEquip.hospital_id,
        name: newEquip.name,
        category: newEquip.category || null,
        quantity: newEquip.quantity,
        status: newEquip.status,
        maintenance_schedule: newEquip.maintenance_schedule || null,
        purchase_date: newEquip.purchase_date || null,
      };
      const { data: insertedEquipment, error } = await supabase
        .from('medical_equipment')
        .insert([insertData])
        .select('*')
        .single();
      
      if (error) throw error;

      // Check for low inventory and send alerts to staff
      if (insertedEquipment && newEquip.quantity <= 5) {
        // Get staff members who should receive equipment alerts (admins and hospital staff)
        const { data: staffMembers } = await supabase
          .from('profiles')
          .select('user_id')
          .in('role', ['admin', 'staff', 'doctor'])
          .eq('hospital_id', newEquip.hospital_id);

        if (staffMembers && staffMembers.length > 0) {
          const staffIds = staffMembers.map(staff => staff.user_id);
          
          await NotificationService.sendEquipmentNotification(
            'LOW_STOCK',
            staffIds,
            {
              id: insertedEquipment.id,
              name: insertedEquipment.name,
              quantity: insertedEquipment.quantity
            }
          );
        }
      }

      // Schedule maintenance reminders if maintenance schedule is provided
      if (insertedEquipment && newEquip.maintenance_schedule) {
        await scheduleMaintenanceReminder(insertedEquipment.id, newEquip.maintenance_schedule);
      }

      setSuccess('Equipment added');
      setError(null);
      setNewEquip({ hospital_id: '', name: '', category: '', quantity: 1, status: 'available', maintenance_schedule: '', purchase_date: '' });
      refetch();
    } catch (err: any) {
      setError(err.message);
      setSuccess(null);
    }
  };

  // Schedule maintenance reminder for equipment
  const scheduleMaintenanceReminder = async (equipmentId: string, maintenanceSchedule: string) => {
    try {
      // Parse maintenance schedule (assuming format like "2024-03-15" or "monthly")
      let maintenanceDate: Date;
      
      if (maintenanceSchedule.includes('-')) {
        // Specific date format
        maintenanceDate = new Date(maintenanceSchedule);
      } else {
        // Relative schedule (e.g., "monthly", "quarterly")
        const now = new Date();
        switch (maintenanceSchedule.toLowerCase()) {
          case 'weekly':
            maintenanceDate = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000));
            break;
          case 'monthly':
            maintenanceDate = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000));
            break;
          case 'quarterly':
            maintenanceDate = new Date(now.getTime() + (90 * 24 * 60 * 60 * 1000));
            break;
          case 'yearly':
            maintenanceDate = new Date(now.getTime() + (365 * 24 * 60 * 60 * 1000));
            break;
          default:
            maintenanceDate = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000)); // Default to 30 days
        }
      }

      // Get equipment details
      const equipment = equipments.find(eq => eq.id === equipmentId);
      if (!equipment) return;

      // Get staff members for notifications
      const { data: staffMembers } = await supabase
        .from('profiles')
        .select('user_id')
        .in('role', ['admin', 'staff', 'doctor'])
        .eq('hospital_id', equipment.hospital_id);

      if (staffMembers && staffMembers.length > 0) {
        const staffIds = staffMembers.map(staff => staff.user_id);
        
        // Schedule maintenance reminder
        for (const staffId of staffIds) {
          await NotificationService.scheduleNotification({
            profile_id: staffId,
            title: 'Equipment Maintenance Due',
            message: `${equipment.name} requires scheduled maintenance`,
            type: 'equipment',
            priority: 'medium',
            action_url: `/equipment/${equipment.id}`,
            data: {
              id: equipment.id,
              name: equipment.name
            }
          }, maintenanceDate);
        }
      }
    } catch (error) {
      console.error('Failed to schedule maintenance reminder:', error);
    }
  };

  // Handle equipment status update
  const handleEquipmentStatusUpdate = async (equipmentId: string, newStatus: 'available' | 'in_use' | 'maintenance' | 'out_of_order') => {
    try {
      const { error } = await supabase
        .from('medical_equipment')
        .update({ 
          status: newStatus, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', equipmentId);

      if (error) throw error;

      // Get equipment details
      const equipment = equipments.find(eq => eq.id === equipmentId);
      if (!equipment) return;

      // Send notifications based on status change
      if (newStatus === 'out_of_order') {
        // Get staff members for critical equipment failure notification
        const { data: staffMembers } = await supabase
          .from('profiles')
          .select('user_id')
          .in('role', ['admin', 'staff', 'doctor'])
          .eq('hospital_id', equipment.hospital_id);

        if (staffMembers && staffMembers.length > 0) {
          const staffIds = staffMembers.map(staff => staff.user_id);
          
          await NotificationService.sendEquipmentNotification(
            'FAILURE',
            staffIds,
            {
              id: equipment.id,
              name: equipment.name
            }
          );
        }
      }

      setSuccess(`Equipment status updated to ${newStatus}`);
      refetch();

    } catch (err: any) {
      setError(`Failed to update equipment status: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className={`text-2xl font-bold mb-6 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Medical Equipment</h1>
      {success && <div className={`mb-4 p-3 rounded-md ${actualTheme === 'dark' ? 'bg-green-800 text-green-200' : 'bg-green-100 text-green-700'}`}>{success}</div>}
      {error && <div className={`mb-4 p-3 rounded-md ${actualTheme === 'dark' ? 'bg-red-800 text-red-200' : 'bg-red-100 text-red-700'}`}>{error}</div>}
      {profile?.role === 'admin' && (
        <div className={`${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'} p-4 rounded-lg shadow-md mb-8`}>
          <h2 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Add Equipment</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="input-field"
              placeholder="Hospital ID"
              value={newEquip.hospital_id}
              onChange={(e) => setNewEquip({ ...newEquip, hospital_id: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Name"
              value={newEquip.name}
              onChange={(e) => setNewEquip({ ...newEquip, name: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Category"
              value={newEquip.category}
              onChange={(e) => setNewEquip({ ...newEquip, category: e.target.value })}
            />
            <input
              type="number"
              className="input-field"
              placeholder="Quantity"
              value={newEquip.quantity}
              onChange={(e) => setNewEquip({ ...newEquip, quantity: Number(e.target.value) })}
            />
            <select
              className="input-field"
              value={newEquip.status}
              onChange={(e) => setNewEquip({ ...newEquip, status: e.target.value })}
            >
              <option value="available">Available</option>
              <option value="in_use">In Use</option>
              <option value="maintenance">Maintenance</option>
            </select>
            <input
              className="input-field"
              placeholder="Maintenance Schedule"
              value={newEquip.maintenance_schedule}
              onChange={(e) => setNewEquip({ ...newEquip, maintenance_schedule: e.target.value })}
            />
            <input
              type="date"
              className="input-field"
              placeholder="Purchase Date"
              value={newEquip.purchase_date}
              onChange={(e) => setNewEquip({ ...newEquip, purchase_date: e.target.value })}
            />
          </div>
          <button onClick={handleCreateEquipment} className="btn-primary mt-4">
            Add Equipment
          </button>
        </div>
      )}
      {/* Equipment List */}
      <div className={`${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'} p-4 rounded-lg shadow-md`}>
        <h2 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Existing Equipment</h2>
        <div className="overflow-x-auto">
          <table className={`min-w-full divide-y ${actualTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
            <thead className={`${actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <tr>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>ID</th>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Hospital</th>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Name</th>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Quantity</th>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Status</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${actualTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
              {equipment?.map((eq) => (
                <tr key={eq.id}>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{eq.id}</td>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{eq.hospital_id}</td>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{eq.name}</td>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{eq.quantity}</td>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'} capitalize`}>{eq.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MedicalEquipment;