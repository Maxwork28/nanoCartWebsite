import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import Layout from "../commonComponents/Layout";
import { authApi } from "../services/authApi";
import { orderApi } from "../services/orderApi";
import { addressApi } from "../services/addressApi";

const Profile = () => {
  const { user, updateProfile, logout, loading } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const tabs = [
    "Profile",
    "Order History",
    "Saved Address",
    "Saved Bank Details",
    "Try Before You Buy (TBYB)",
    "Become Partner",
    "Settings",
    "Help Center",
  ];
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [partnerForm, setPartnerForm] = useState(() => {
    try {
      const raw = localStorage.getItem('maahi_partner_form_v1');
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });
  const [partnerStep, setPartnerStep] = useState(() => {
    try { return localStorage.getItem('maahi_partner_step_v1') || 'form'; } catch { return 'form'; }
  });
  const [partnerOtp, setPartnerOtp] = useState(['','','','','','']);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: ''
  });
  const [updateLoading, setUpdateLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [fetchedProfileData, setFetchedProfileData] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState(null);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressError, setAddressError] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    name: '',
    phoneNumber: '',
    addressLine1: '',
    cityTown: '',
    state: '',
    pincode: '',
    isDefault: false
  });
  const [addressFormLoading, setAddressFormLoading] = useState(false);

  // Fetch profile data on component mount
  useEffect(() => {
    const fetchProfile = async () => {
      if (user && user.phoneNumber) {
        try {
          setProfileLoading(true);
          setProfileError(null);
          console.log('📱 Fetching fresh profile data...');
          
          const response = await authApi.getProfile();
          console.log('✅ Profile data fetched:', response);
          
          // Extract data from response (API returns { data: { name, email, phoneNumber } })
          const profileData = response.data || response;
          console.log('📋 Extracted profile data:', profileData);
          
          // Store fetched profile data
          setFetchedProfileData(profileData);
          
          // Update profile form with fresh data
          setProfileForm({
            name: profileData.name || '',
            email: profileData.email || ''
          });
        } catch (error) {
          console.error('❌ Error fetching profile:', error);
          setProfileError('Failed to fetch profile data');
          // Fallback to existing user data
          setProfileForm({
            name: user.name || '',
            email: user.email || ''
          });
        } finally {
          setProfileLoading(false);
        }
      } else {
        // Use static fallback data
        setProfileForm({
          name: "John Doe",
          email: "john.doe@example.com"
        });
      }
    };

    fetchProfile();
  }, [user]);

  // Update profile form when user data changes
  useEffect(() => {
    const currentUser = user || {
      name: "John Doe",
      email: "john.doe@example.com"
    };
    setProfileForm({
      name: currentUser.name || '',
      email: currentUser.email || ''
    });
  }, [user]);

  // Fetch addresses when Saved Address tab is active
  useEffect(() => {
    const fetchAddresses = async () => {
      if (activeTab === 'Saved Address' && user && user.phoneNumber) {
        try {
          setAddressLoading(true);
          setAddressError(null);
          console.log('🏠 Fetching addresses from API...');
          
          const response = await addressApi.getAddresses();
          console.log('✅ Addresses fetched from API:', response);
          
          // Handle API response structure
          const addressData = response.addresses || response;
          if (addressData && addressData.addressDetail) {
            setSavedAddresses(addressData.addressDetail);
          } else {
            setSavedAddresses([]);
          }
        } catch (error) {
          console.error('❌ Error fetching addresses from API:', error);
          
          // Check if it's a "no addresses found" error (404)
          if (error.status === 404 || error.message?.includes('No addresses found')) {
            // This is normal for new users - no need to show error
            setAddressError(null);
            setSavedAddresses([]);
          } else {
            // Only show error for actual failures
          setAddressError('Failed to fetch addresses');
          }
          
          // Fallback to localStorage
          try {
            const bookRaw = localStorage.getItem('maahi_addr_book_v1');
            const book = bookRaw ? JSON.parse(bookRaw) : [];
            setSavedAddresses(book);
          } catch { 
            setSavedAddresses([]); 
          }
        } finally {
          setAddressLoading(false);
        }
      } else if (activeTab === 'Saved Address') {
        // For non-authenticated users, use localStorage
        try {
          const bookRaw = localStorage.getItem('maahi_addr_book_v1');
          const book = bookRaw ? JSON.parse(bookRaw) : [];
          setSavedAddresses(book);
        } catch { 
          setSavedAddresses([]); 
        }
      }
    };

    fetchAddresses();
  }, [activeTab, user]);

  // Fetch orders when Order History tab is active
  useEffect(() => {
    const fetchOrders = async () => {
      if (activeTab === 'Order History' && user && user.phoneNumber) {
        try {
          setOrderLoading(true);
          setOrderError(null);
          console.log('📦 Fetching order history from API...');
          
          const response = await orderApi.getOrderHistory();
          console.log('✅ Orders fetched from API:', response);
          
          // Handle API response structure
          const orderData = response.data || response;
          setOrders(Array.isArray(orderData) ? orderData : []);
        } catch (error) {
          console.error('❌ Error fetching orders from API:', error);
          setOrderError('Failed to fetch order history');
          
          // Fallback to localStorage
          try {
            const raw = localStorage.getItem('maahi_orders_v1');
            setOrders(raw ? JSON.parse(raw) : []);
          } catch { 
            setOrders([]); 
          }
        } finally {
          setOrderLoading(false);
        }
      } else if (activeTab === 'Order History') {
        // For non-authenticated users, use localStorage
        try {
          const raw = localStorage.getItem('maahi_orders_v1');
          setOrders(raw ? JSON.parse(raw) : []);
        } catch { 
          setOrders([]); 
        }
      }
    };

    fetchOrders();
  }, [activeTab, user]);

  const updatePartnerField = (key, value) => {
    setPartnerForm((prev) => {
      const next = { ...prev, [key]: value };
      try { localStorage.setItem('maahi_partner_form_v1', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const goToPartnerVerify = () => {
    setPartnerStep('verify');
    try { localStorage.setItem('maahi_partner_step_v1', 'verify'); } catch {}
  };

  const handlePartnerOtpChange = (idx, val) => {
    const digit = val.replace(/[^0-9]/g, '').slice(0,1);
    const next = [...partnerOtp];
    next[idx] = digit;
    setPartnerOtp(next);
    // focus next input
    const nextEl = document.getElementById(`pt-otp-${idx+1}`);
    if (digit && nextEl) nextEl.focus();
  };

  const handleSubmitPartnerOtp = (e) => {
    e.preventDefault();
    const code = partnerOtp.join('');
    if (code.length === 6) {
      try { localStorage.setItem('maahi_partner_verified_v1', JSON.stringify({ verified: true, code, at: Date.now() })); } catch {}
      // keep on verify screen; could show message or move back
    }
  };

  // Profile update functions
  const handleProfileInputChange = (e) => {
    const { name, value } = e.target;
    setProfileForm(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error messages when user starts typing
    if (profileError) {
      setProfileError(null);
    }
  };

  const handleEditProfile = () => {
    setIsEditingProfile(true);
    // Clear any existing error messages
    setProfileError(null);
    setUpdateSuccess(false);
  };

  const handleProfileSave = async () => {
    try {
      setUpdateLoading(true);
      setProfileError(null);
      setUpdateSuccess(false);
      
      // Only call API if user is authenticated, otherwise just update local state
      if (user && updateProfile) {
        console.log('💾 Saving profile data:', profileForm);
        const response = await updateProfile(profileForm);
        console.log('✅ Profile updated successfully:', response);
        
        // Update fetched profile data with the new data
        setFetchedProfileData(prev => ({
          ...prev,
          ...profileForm
        }));
        
        setUpdateSuccess(true);
        
        // Auto-hide success message after 3 seconds
        setTimeout(() => setUpdateSuccess(false), 3000);
      } else {
        // For non-authenticated users, just update local state
        console.log('📝 Updating local profile data (no API call)');
        setUpdateSuccess(true);
        setTimeout(() => setUpdateSuccess(false), 3000);
      }
      
      setIsEditingProfile(false);
    } catch (error) {
      console.error('❌ Error updating profile:', error);
      setProfileError(error.response?.data?.message || error.message || 'Failed to update profile');
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Only call logout API if user is authenticated
      if (user && logout) {
        await logout();
      }
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  // Address management functions
  const handleEditAddress = async (addressId) => {
    try {
      console.log('✏️ Editing address:', addressId);
      // Navigate to edit address page or open modal
      navigate(`/edit-address/${addressId}`);
    } catch (error) {
      console.error('❌ Error editing address:', error);
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      if (window.confirm('Are you sure you want to delete this address?')) {
        console.log('🗑️ Deleting address:', addressId);
        await addressApi.deleteAddress(addressId);
        
        // Refresh addresses
        const response = await addressApi.getAddresses();
        const addressData = response.addresses || response;
        if (addressData && addressData.addressDetail) {
          setSavedAddresses(addressData.addressDetail);
        }
        
        console.log('✅ Address deleted successfully');
      }
    } catch (error) {
      console.error('❌ Error deleting address:', error);
      alert('Failed to delete address. Please try again.');
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    try {
      console.log('⭐ Setting default address:', addressId);
      // Find the address to update
      const address = savedAddresses.find(addr => addr._id === addressId);
      if (address) {
        await addressApi.updateAddress(addressId, { isDefault: true });
        
        // Refresh addresses
        const response = await addressApi.getAddresses();
        const addressData = response.addresses || response;
        if (addressData && addressData.addressDetail) {
          setSavedAddresses(addressData.addressDetail);
        }
        
        console.log('✅ Default address updated successfully');
      }
    } catch (error) {
      console.error('❌ Error setting default address:', error);
      alert('Failed to set default address. Please try again.');
    }
  };

  // Address form handling functions
  const handleAddressInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAddressForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      setAddressFormLoading(true);
      console.log('📍 Adding new address:', addressForm);
      
      if (user && user.phoneNumber) {
        // Call API to add address
        await addressApi.createAddress(addressForm);
        
        // Refresh addresses
        const response = await addressApi.getAddresses();
        const addressData = response.addresses || response;
        if (addressData && addressData.addressDetail) {
          setSavedAddresses(addressData.addressDetail);
        }
      } else {
        // For non-authenticated users, save to localStorage
        const newAddress = {
          ...addressForm,
          _id: `addr_${Date.now()}`,
          createdAt: new Date().toISOString()
        };
        const updatedAddresses = [...savedAddresses, newAddress];
        setSavedAddresses(updatedAddresses);
        localStorage.setItem('maahi_addr_book_v1', JSON.stringify(updatedAddresses));
      }
      
      // Reset form and hide it
      setAddressForm({
        name: '',
        phoneNumber: '',
        addressLine1: '',
        cityTown: '',
        state: '',
        pincode: '',
        isDefault: false
      });
      setShowAddressForm(false);
      
      console.log('✅ Address added successfully');
    } catch (error) {
      console.error('❌ Error adding address:', error);
      alert('Failed to add address. Please try again.');
    } finally {
      setAddressFormLoading(false);
    }
  };

  // Always start Become Partner on the form step when user opens that tab
  useEffect(() => {
    if (activeTab === 'Become Partner') {
      setPartnerStep('form');
      try { localStorage.setItem('maahi_partner_step_v1', 'form'); } catch {}
    }
  }, [activeTab]);

  const SavedAddresses = () => {
    // Loading state
    if (addressLoading) {
      return (
        <div className="mb-4 p-3 bg-blue-100 border border-blue-400 text-blue-700 rounded-md">
          🏠 Loading addresses...
        </div>
      );
    }

    // Error state - only show for actual errors, not "no addresses found"
    if (addressError) {
      return (
        <div className="space-y-4">
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md">
          ❌ {addressError}
          </div>
          
          {/* Still show the form even if there's an error */}
          {showAddressForm ? (
            <form onSubmit={handleAddAddress} className="space-y-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h3 className="text-lg font-medium text-gray-900">Add New Address</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">NAME *</label>
                  <input
                    type="text"
                    name="name"
                    value={addressForm.name}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter full name"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">PHONE NUMBER *</label>
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={addressForm.phoneNumber}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-500 font-medium mb-1">ADDRESS LINE 1 *</label>
                <input
                  type="text"
                  name="addressLine1"
                  value={addressForm.addressLine1}
                  onChange={handleAddressInputChange}
                  required
                  className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                  placeholder="Enter street address"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">CITY/TOWN *</label>
                  <input
                    type="text"
                    name="cityTown"
                    value={addressForm.cityTown}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter city"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">STATE *</label>
                  <input
                    type="text"
                    name="state"
                    value={addressForm.state}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter state"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">PINCODE *</label>
                  <input
                    type="text"
                    name="pincode"
                    value={addressForm.pincode}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter pincode"
                  />
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="isDefault"
                  checked={addressForm.isDefault}
                  onChange={handleAddressInputChange}
                  className="w-4 h-4 text-orange-500 border-gray-300 rounded focus:ring-orange-500"
                />
                <label className="ml-2 text-sm text-gray-700">Set as default address</label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddressForm(false);
                    setAddressForm({
                      name: '',
                      phoneNumber: '',
                      addressLine1: '',
                      cityTown: '',
                      state: '',
                      pincode: '',
                      isDefault: false
                    });
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addressFormLoading}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors disabled:opacity-50"
                >
                  {addressFormLoading ? 'Adding...' : 'Add Address'}
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setShowAddressForm(true)}
              className="inline-flex items-center gap-2 px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium bg-white hover:bg-gray-50 transition-colors"
            >
              <span className="text-lg leading-none">＋</span>
              ADD NEW ADDRESS
            </button>
          )}
        </div>
      );
    }

    // No addresses
    if (!savedAddresses || savedAddresses.length === 0) {
      return (
        <div className="space-y-4">
        <div className="text-sm text-gray-600">
            No addresses saved yet. Add your first address below.
          </div>
          
          {/* Add Address Form */}
          {showAddressForm ? (
            <form onSubmit={handleAddAddress} className="space-y-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h3 className="text-lg font-medium text-gray-900">Add New Address</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">NAME *</label>
                  <input
                    type="text"
                    name="name"
                    value={addressForm.name}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter full name"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">PHONE NUMBER *</label>
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={addressForm.phoneNumber}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-500 font-medium mb-1">ADDRESS LINE 1 *</label>
                <input
                  type="text"
                  name="addressLine1"
                  value={addressForm.addressLine1}
                  onChange={handleAddressInputChange}
                  required
                  className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                  placeholder="Enter street address"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">CITY/TOWN *</label>
                  <input
                    type="text"
                    name="cityTown"
                    value={addressForm.cityTown}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter city"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">STATE *</label>
                  <input
                    type="text"
                    name="state"
                    value={addressForm.state}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter state"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">PINCODE *</label>
                  <input
                    type="text"
                    name="pincode"
                    value={addressForm.pincode}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter pincode"
                  />
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="isDefault"
                  checked={addressForm.isDefault}
                  onChange={handleAddressInputChange}
                  className="w-4 h-4 text-orange-500 border-gray-300 rounded focus:ring-orange-500"
                />
                <label className="ml-2 text-sm text-gray-700">Set as default address</label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddressForm(false);
                    setAddressForm({
                      name: '',
                      phoneNumber: '',
                      addressLine1: '',
                      cityTown: '',
                      state: '',
                      pincode: '',
                      isDefault: false
                    });
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addressFormLoading}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors disabled:opacity-50"
                >
                  {addressFormLoading ? 'Adding...' : 'Add Address'}
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setShowAddressForm(true)}
              className="inline-flex items-center gap-2 px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium bg-white hover:bg-gray-50 transition-colors"
            >
              <span className="text-lg leading-none">＋</span>
              ADD NEW ADDRESS
            </button>
          )}
        </div>
      );
    }

    // Find default address
    const defaultAddress = savedAddresses.find(addr => addr.isDefault);
    const otherAddresses = savedAddresses.filter(addr => !addr.isDefault);

    return (
      <div className="space-y-4">
        {/* Default Address Section */}
        {defaultAddress && (
          <div>
            <div className="text-xs text-gray-500 mb-2">Default Address</div>
            <div className="rounded-lg bg-[#f2f2f2] p-4 flex items-start justify-between">
              <div className="flex-1">
                <div className="font-bold text-gray-900 text-sm">{defaultAddress.name || '—'}</div>
                <div className="text-xs text-gray-600 mt-1 leading-relaxed">
                  {defaultAddress.addressLine1}, {defaultAddress.cityTown}, {defaultAddress.state} - {defaultAddress.pincode}
                  {defaultAddress.phoneNumber && <div className="mt-1">{defaultAddress.phoneNumber}</div>}
                </div>
              </div>
              <div className="flex items-center gap-3 ml-4">
                <button 
                  title="Edit" 
                  className="p-2 hover:bg-gray-200 rounded text-gray-600 hover:text-gray-800"
                  onClick={() => handleEditAddress(defaultAddress._id)}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button 
                  title="Delete" 
                  className="p-2 hover:bg-gray-200 rounded text-gray-600 hover:text-red-600"
                  onClick={() => handleDeleteAddress(defaultAddress._id)}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
                <button title="Set Default" className="p-2 bg-orange-500 text-white rounded">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Divider */}
        {defaultAddress && otherAddresses.length > 0 && (
          <div className="border-t border-gray-200"></div>
        )}

        {/* More Addresses Section */}
        {otherAddresses.length > 0 && (
          <div>
            <div className="text-xs text-gray-500 mb-2">More Addresses</div>
            <div className="space-y-3">
              {otherAddresses.map((addr, idx) => (
                <div key={addr._id || `addr-${idx}`} className="rounded-lg bg-[#fafafa] p-4 flex items-start justify-between">
                  <div className="flex-1">
                    <div className="font-bold text-gray-900 text-sm">{addr.name}</div>
                    <div className="text-xs text-gray-600 mt-1 leading-relaxed">
                      {addr.addressLine1}, {addr.cityTown}, {addr.state} - {addr.pincode}
                      {addr.phoneNumber && <div className="mt-1">{addr.phoneNumber}</div>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    <button 
                      title="Edit" 
                      className="p-2 hover:bg-gray-200 rounded text-gray-500 hover:text-gray-700"
                      onClick={() => handleEditAddress(addr._id)}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button 
                      title="Delete" 
                      className="p-2 hover:bg-gray-200 rounded text-gray-500 hover:text-red-600"
                      onClick={() => handleDeleteAddress(addr._id)}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                    <button 
                      title="Set Default" 
                      className="p-2 border border-gray-300 rounded text-gray-500 hover:bg-gray-100"
                      onClick={() => handleSetDefaultAddress(addr._id)}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add New Address Section */}
        <div className="pt-4">
          {showAddressForm ? (
            <form onSubmit={handleAddAddress} className="space-y-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h3 className="text-lg font-medium text-gray-900">Add New Address</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">NAME *</label>
                  <input
                    type="text"
                    name="name"
                    value={addressForm.name}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter full name"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">PHONE NUMBER *</label>
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={addressForm.phoneNumber}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-500 font-medium mb-1">ADDRESS LINE 1 *</label>
                <input
                  type="text"
                  name="addressLine1"
                  value={addressForm.addressLine1}
                  onChange={handleAddressInputChange}
                  required
                  className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                  placeholder="Enter street address"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">CITY/TOWN *</label>
                  <input
                    type="text"
                    name="cityTown"
                    value={addressForm.cityTown}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter city"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">STATE *</label>
                  <input
                    type="text"
                    name="state"
                    value={addressForm.state}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter state"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">PINCODE *</label>
                  <input
                    type="text"
                    name="pincode"
                    value={addressForm.pincode}
                    onChange={handleAddressInputChange}
                    required
                    className="w-full h-10 border border-gray-300 rounded-lg px-3 text-sm focus:outline-none focus:border-gray-400"
                    placeholder="Enter pincode"
                  />
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="isDefault"
                  checked={addressForm.isDefault}
                  onChange={handleAddressInputChange}
                  className="w-4 h-4 text-orange-500 border-gray-300 rounded focus:ring-orange-500"
                />
                <label className="ml-2 text-sm text-gray-700">Set as default address</label>
              </div>

              <div className="flex gap-3 pt-2">
          <button 
                  type="button"
                  onClick={() => {
                    setShowAddressForm(false);
                    setAddressForm({
                      name: '',
                      phoneNumber: '',
                      addressLine1: '',
                      cityTown: '',
                      state: '',
                      pincode: '',
                      isDefault: false
                    });
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addressFormLoading}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors disabled:opacity-50"
                >
                  {addressFormLoading ? 'Adding...' : 'Add Address'}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex justify-center">
              <button 
                onClick={() => setShowAddressForm(true)}
            className="inline-flex items-center gap-2 px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium bg-white hover:bg-gray-50 transition-colors"
          >
            <span className="text-lg leading-none">＋</span>
            ADD NEW ADDRESS
          </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Use fetched profile data or fallback to user data or static data
  const displayUser = fetchedProfileData || user || {
    name: "John Doe",
    email: "john.doe@example.com", 
    phoneNumber: "9876543210",
    mobile: "9876543210"
  };

  // Debug logging for displayUser
  console.log('👤 Display user data:', {
    fetchedProfileData,
    user,
    displayUser,
    profileForm
  });

  return (
    <Layout>
      <div className="py-12">
        <div className="max-w-7xl mx-auto px-6 flex">
          {/* Sidebar */}
          <aside className="w-56 border-r border-gray-200 pr-4">
            <nav className="space-y-1">
              {tabs.map((item, idx) => (
                <button
                  key={item}
                  onClick={() => setActiveTab(item)}
                  className={`block w-full text-left px-4 py-3 text-sm rounded ${activeTab === item ? 'text-white' : 'text-gray-700 hover:bg-gray-50'}`}
                  style={{
                    backgroundColor: activeTab === item ? '#D2691E' : 'transparent'
                  }}
                >
                  {item}
                </button>
              ))}
            </nav>
            <button
              className="mt-12 px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
              onClick={handleLogout}
            >
              Logout
            </button>
        </aside>

        {/* Main content */}
          <main className="flex-1 pl-8">
          {activeTab === 'Profile' && (
              <>
                {/* Header row */}
                <div className="flex items-start justify-between">
                  <div>
                    <h1 className="text-3xl font-semibold text-gray-800">Hi, {displayUser.name || "User"}</h1>
                    <p className="text-sm text-gray-500 mt-2">Welcome to your profile!</p>
          </div>

                  {/* Logo Card */}
                  <div className="w-28 h-28 flex items-center justify-center">
                    <img src="/assets/user/Nano.svg" alt="Nano Logo" className="w-20 h-20 object-contain" />
                  </div>
                </div>

              {/* Success Message */}
              {updateSuccess && (
                <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded-md">
                  ✅ Profile updated successfully!
                </div>
              )}

              {/* Error Message */}
              {profileError && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md">
                  ❌ {profileError}
                </div>
              )}

              {/* Loading Message */}
              {profileLoading && (
                <div className="mb-4 p-3 bg-blue-100 border border-blue-400 text-blue-700 rounded-md">
                  📱 Loading profile data...
                </div>
              )}

                {/* Form */}
                <div className="mt-8 space-y-6">
                  {/* Name */}
                <div>
                    <label className="block text-xs tracking-wide text-gray-400 mb-2">NAME</label>
                  <input 
                      type="text"
                    readOnly={!isEditingProfile}
                    value={isEditingProfile ? profileForm.name : (displayUser?.name || "")} 
                    onChange={isEditingProfile ? handleProfileInputChange : undefined}
                    name="name"
                      className="w-full rounded border border-gray-200 bg-white px-4 py-3 text-gray-700 shadow-sm focus:outline-none"
                  />
                </div>
                  {/* Mobile */}
                <div>
                    <label className="block text-xs tracking-wide text-gray-400 mb-2">MOBILE</label>
                    <input
                      type="text"
                      readOnly
                      value={`+91 - ${displayUser?.phoneNumber || displayUser?.mobile || ""}`}
                      className="w-full rounded border border-gray-200 bg-white px-4 py-3 text-gray-700 shadow-sm focus:outline-none"
                    />
                </div>
                  {/* Email */}
                <div>
                    <label className="block text-xs tracking-wide text-gray-400 mb-2">EMAIL</label>
                  <input 
                      type="email"
                    readOnly={!isEditingProfile}
                    value={isEditingProfile ? profileForm.email : (displayUser?.email || "")} 
                    onChange={isEditingProfile ? handleProfileInputChange : undefined}
                    name="email"
                      className="w-full rounded border border-gray-200 bg-white px-4 py-3 text-gray-700 shadow-sm focus:outline-none"
                  />
              </div>

                {!isEditingProfile ? (
                  <button 
                      className="mt-2 inline-flex items-center justify-center rounded border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 shadow-sm hover:bg-gray-50"
                    onClick={handleEditProfile}
                  >
                      EDIT DETAILS
                  </button>
                ) : (
                    <div className="flex gap-3">
                    <button 
                        className="mt-2 inline-flex items-center justify-center rounded border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 shadow-sm hover:bg-gray-50"
                      onClick={() => {
                        setIsEditingProfile(false);
                        setProfileError(null);
                        setUpdateSuccess(false);
                      }}
                    >
                      Cancel
                    </button>
                    <button 
                        className="mt-2 inline-flex items-center justify-center rounded border border-gray-300 bg-black px-4 py-2 text-sm text-white shadow-sm hover:bg-gray-800 disabled:opacity-50"
                      onClick={handleProfileSave}
                      disabled={updateLoading}
                    >
                      {updateLoading ? 'Saving...' : 'Save Changes'}
                    </button>
                    </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'Saved Address' && (
            <div className="mt-2">
              <h2 className="text-xl font-semibold mb-3">Saved Addresses</h2>
              <SavedAddresses />
            </div>
          )}

          {activeTab === 'Order History' && (
            <div className="mt-2">
              <h2 className="text-xl font-semibold mb-3">Order History</h2>
              
              {/* Loading State */}
              {orderLoading && (
                <div className="mb-4 p-3 bg-blue-100 border border-blue-400 text-blue-700 rounded-md">
                  📦 Loading order history...
                </div>
              )}

              {/* Error State */}
              {orderError && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md">
                  ❌ {orderError}
                </div>
              )}

              {/* Orders Display */}
              {(!orders || orders.length === 0) ? (
                <div className="text-sm text-gray-600">
                  {orderLoading ? 'Loading...' : 'You have not placed any orders yet.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order, index) => {
                    const orderId = order.orderId || order._id || order.id;
                    console.log('🔍 Order data for navigation:', { order, orderId, index });
                    return (
                    <div key={orderId || `order-${index}`} className="rounded-md bg-[#f8eee8] cursor-pointer" onClick={() => {
                      console.log('🖱️ Clicking on order:', orderId);
                      if (orderId) {
                        const cleanOrderId = String(orderId).replace('#','');
                        const targetUrl = `/orders/${cleanOrderId}`;
                        console.log('🌐 Navigating to URL:', targetUrl);
                        navigate(targetUrl);
                      } else {
                        console.error('❌ No order ID found for order:', order);
                        alert('Order ID not found');
                      }
                    }}>
                      <div className="p-4 flex items-start gap-4">
                        <div className="w-16 h-16 rounded-md overflow-hidden bg-gray-100 shrink-0">
                          <img 
                            src={order.orderDetails?.[0]?.itemId?.image || order.items?.[0]?.image} 
                            alt={order.orderDetails?.[0]?.itemId?.name || order.items?.[0]?.name || 'Product'} 
                            className="w-full h-full object-cover" 
                          />
                        </div>
                        <div className="flex-1">
                          <div className="text-[11px] text-gray-600">ID: {order.orderId || order.id || '#—'}</div>
                          <div className="text-sm font-medium text-gray-900">
                            {order.orderDetails?.[0]?.itemId?.name || order.items?.[0]?.name || 'Product'}
                          </div>
                          <div className="text-xs text-gray-600">
                            Size: {order.orderDetails?.[0]?.size || order.items?.[0]?.size || '-'} , 
                            Qty: {order.orderDetails?.[0]?.quantity || order.items?.[0]?.qty || 1}
                          </div>
                          <div className="text-xs text-gray-600 mt-1">
                            Total: ₹{order.totalAmount || order.total || '—'}
                          </div>
                        </div>
                        <div className="text-right text-[12px] text-gray-700 leading-5">
                          <div className="font-medium">{order.orderStatus || order.status || 'Order Confirmed'}</div>
                          <div className="text-[10px] text-gray-500">
                            {new Date(order.createdAt || order.orderDate).toLocaleDateString(undefined, { day: '2-digit', month: 'long', year: 'numeric' })}
                          </div>
                          <div className="text-[10px] text-gray-500 mt-1">
                            Payment: {order.paymentStatus || order.payment || 'Pending'}
                          </div>
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'Become Partner' && partnerStep === 'form' && (
            <div className="mt-2">
              <h2 className="text-2xl font-semibold mb-1">Become Partner</h2>
              <p className="text-sm text-gray-600 mb-4">Enter required details to become our partner. <span className="text-orange-600">*</span> Required</p>

              <form className="space-y-4 max-w-none w-full">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">NAME <span className="text-orange-500">*</span></label>
                    <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.name ?? (user.name || '')} onChange={(e) => updatePartnerField('name', e.target.value)} placeholder="Enter here" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">MOBILE NO <span className="text-orange-500">*</span></label>
                    <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.mobile ?? (user.mobile ? `+91 - ${user.mobile}` : '')} onChange={(e) => updatePartnerField('mobile', e.target.value)} placeholder="+91 - XXXXXXXX" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">EMAIL <span className="text-orange-500">*</span></label>
                    <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.email ?? (user.email || '')} onChange={(e) => updatePartnerField('email', e.target.value)} placeholder="Enter here" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">SHOP NAME <span className="text-orange-500">*</span></label>
                    <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.shopName ?? ''} onChange={(e) => updatePartnerField('shopName', e.target.value)} placeholder="Enter here" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">GST NO</label>
                    <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.gst ?? ''} onChange={(e) => updatePartnerField('gst', e.target.value)} placeholder="Enter here" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">PAN NO <span className="text-orange-500">*</span></label>
                    <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.pan ?? ''} onChange={(e) => updatePartnerField('pan', e.target.value)} placeholder="Enter here" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">PINCODE <span className="text-orange-500">*</span></label>
                    <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.pincode ?? ''} onChange={(e) => updatePartnerField('pincode', e.target.value)} placeholder="Enter here" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">CITY / TOWN <span className="text-orange-500">*</span></label>
                    <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.city ?? ''} onChange={(e) => updatePartnerField('city', e.target.value)} placeholder="Enter here" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">STATE <span className="text-orange-500">*</span></label>
                    <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.state ?? ''} onChange={(e) => updatePartnerField('state', e.target.value)} placeholder="Enter here" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 font-light mb-1">SHOP IMAGE</label>
                    <div className="flex items-center gap-3">
                      <input type="file" className="flex-1 h-11 border border-gray-300 rounded-lg px-3 text-sm file:mr-3 file:py-2 file:px-3 file:border-0 file:bg-gray-100" onChange={(e) => updatePartnerField('shopImage', e.target.files?.[0]?.name || '')} />
                      <button type="button" className="h-11 px-4 rounded-lg bg-orange-600 text-white text-sm inline-flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M12 3l4 4h-3v6h-2V7H8l4-4z"/><path d="M4 14h16v5H4z"/></svg>
                        Upload
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500 font-light mb-1">SHOP ADDRESS <span className="text-orange-500">*</span></label>
                  <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.shopAddress ?? ''} onChange={(e) => updatePartnerField('shopAddress', e.target.value)} placeholder="Enter here" />
                </div>

                <div>
                  <label className="block text-xs text-gray-500 font-light mb-1">MAP LOCATION URL</label>
                  <input className="w-full h-11 border border-gray-300 rounded-lg px-4 text-sm font-medium placeholder-[#888] focus:outline-none focus:ring-0 focus:border-gray-400" value={partnerForm.mapUrl ?? ''} onChange={(e) => updatePartnerField('mapUrl', e.target.value)} placeholder="Enter here" />
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <button type="button" onClick={goToPartnerVerify} className="px-6 h-10 rounded-lg bg-black text-white text-sm font-semibold">CONTINUE</button>
                </div>
                </form>
              </div>
            )}

            {activeTab === 'Become Partner' && partnerStep === 'verify' && (
              <div>
                <h2 className="text-2xl font-semibold mb-1">Become Partner</h2>
                <p className="text-sm text-gray-600 mb-4">Enter the partner verification code.</p>

                <div className="rounded border bg-orange-50/50 p-3 text-xs text-gray-700 w-full">Partner Registration is incomplete without the code. If you're unable to reach us, don't worry! Our team will contact you shortly.</div>

                <form onSubmit={handleSubmitPartnerOtp} className="mt-4 space-y-4 w-full">
                  <div className="flex items-center justify-center gap-4">
                    {partnerOtp.map((v, i) => (
                      <input
                        key={i}
                        id={`pt-otp-${i}`}
                        inputMode="numeric"
                        className="w-16 h-16 border rounded text-center text-xl"
                        value={v}
                        onChange={(e) => handlePartnerOtpChange(i, e.target.value)}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-700">Having trouble logging in? <a className="text-orange-600 underline" href="#">WHATSAPP NOW</a></span>
                    <button type="submit" className="px-5 h-10 rounded bg-black text-white text-sm">SUBMIT</button>
                  </div>
                </form>
              </div>
            )}
        </main>
      </div>
      </div>
    </Layout>
  );
};

export default Profile;


