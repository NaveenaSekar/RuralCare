import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  Phone, 
  MapPin, 
  AlertTriangle,
  Truck,
  Shield,
  Users,
  Star,
  Navigation,
  RefreshCw,
  Map as MapIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { hospitalsService } from '../services/hospitalsService';
import { geolocationService } from '../services/geolocationService';
import LocationPermission from '../components/LocationPermission';
import './Emergency.css';
import './EmergencyMap.css';

// Fix Leaflet default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom marker icons
const userIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTQiIGZpbGw9IiMyNTYzRUIiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMyIvPgo8Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSI2IiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16]
});

const hospitalIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTE2IDJDMTIuMTMgMiA5IDUuMTMgOSA5YzAgNi4yNSA3IDE0IDcgMTRzNy03Ljc1IDctMTRjMC0zLjg3LTMuMTMtNy03LTd6IiBmaWxsPSIjREMyNjI2IiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjIiLz4KPHBhdGggZD0iTTE2IDVjLTIuMjEgMC00IDEuNzktNCA0czEuNzkgNCA0IDQgNC0xLjc5IDQtNC0xLjc5LTQtNC00eiIgZmlsbD0id2hpdGUiLz4KPHJlY3QgeD0iMTQuNSIgeT0iNi41IiB3aWR0aD0iMyIgaGVpZ2h0PSI1IiBmaWxsPSIjREMyNjI2Ii8+CjxyZWN0IHg9IjEyLjUiIHk9IjguNSIgd2lkdGg9IjciIGhlaWdodD0iMSIgZmlsbD0iI0RDMjYyNiIvPgo8L3N2Zz4=',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32]
});

// Component to recenter map when location changes
function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, 13);
    }
  }, [center, map]);
  return null;
}

const Emergency = () => {
  const { userLocation: authUserLocation, requestLocationPermission } = useAuth();
  const [nearbyHospitals, setNearbyHospitals] = useState([]);
  const [showLocationPermission, setShowLocationPermission] = useState(false);
  const [isLoadingHospitals, setIsLoadingHospitals] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [mapCenter, setMapCenter] = useState(null);

  const loadNearbyHospitals = useCallback(async () => {
    const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5002';

    if (authUserLocation) {
      setIsLoadingHospitals(true);
      try {
        // Try backend first
        const resp = await fetch(`${API_URL}/api/emergency/hospitals`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            latitude: authUserLocation.latitude,
            longitude: authUserLocation.longitude,
            radius: 5000
          })
        });

        if (resp.ok) {
          const data = await resp.json();
          const hospitals = (data.hospitals || []).map((h) => {
            const lat = h.location?.lat;
            const lng = h.location?.lng;
            const distance = (lat && lng)
              ? geolocationService.calculateDistance(
                  authUserLocation.latitude,
                  authUserLocation.longitude,
                  lat,
                  lng
                )
              : undefined;
            return {
              id: h.osmId ? `osm-${h.osmId}` : `${h.name}-${Math.random()}`,
              tamilName: h.name || 'மருத்துவமனை',
              tamilAddress: h.address || '',
              phone: h.phone || '',
              rating: h.rating,
              distance,
              specialties: []
            };
          });

          if (hospitals.length > 0) {
            setNearbyHospitals(hospitals.slice(0, 5));
            return; // done
          }
        }

        // Fallback to local static list if backend returns empty
        const localHospitals = hospitalsService.getNearbyHospitals(
          authUserLocation.latitude,
          authUserLocation.longitude,
          50
        );
        setNearbyHospitals(localHospitals.slice(0, 5));
      } catch (error) {
        console.error('Error loading nearby hospitals:', error);
        // Fallback to all hospitals if location-based search fails
        setNearbyHospitals(hospitalsService.getAllHospitals().slice(0, 5));
      } finally {
        setIsLoadingHospitals(false);
      }
    } else {
      // Show all hospitals if no location available
      setNearbyHospitals(hospitalsService.getAllHospitals().slice(0, 5));
    }
  }, [authUserLocation]);

  // Load nearby hospitals when component mounts or location changes
  useEffect(() => {
    loadNearbyHospitals();
    // Set map center to user location if available
    if (authUserLocation) {
      setMapCenter([authUserLocation.latitude, authUserLocation.longitude]);
    }
  }, [loadNearbyHospitals, authUserLocation]);

  const handleLocationGranted = (location) => {
    setShowLocationPermission(false);
    loadNearbyHospitals();
  };

  const handleLocationDenied = () => {
    setShowLocationPermission(false);
    // Show all hospitals without location-based filtering
    setNearbyHospitals(hospitalsService.getAllHospitals().slice(0, 5));
  };

  const handleRequestLocation = () => {
    setShowLocationPermission(true);
  };

  const handleRefreshLocation = async () => {
    try {
      await requestLocationPermission();
      loadNearbyHospitals();
    } catch (error) {
      console.error('Error refreshing location:', error);
    }
  };

  const emergencyNumbers = [
    {
      name: 'அவசரகால சேவை',
      number: '108',
      description: 'அம்புலன்ஸ் மற்றும் அவசர சிகிச்சை',
      icon: Truck,
      color: 'red'
    },
    {
      name: 'காவல்துறை',
      number: '100',
      description: 'காவல்துறை அவசர சேவை',
      icon: Shield,
      color: 'blue'
    },
    {
      name: 'தீயணைப்பு சேவை',
      number: '101',
      description: 'தீயணைப்பு மற்றும் மீட்பு சேவை',
      icon: AlertTriangle,
      color: 'orange'
    },
    {
      name: 'மகளிர் உதவி',
      number: '1091',
      description: 'மகளிர் உதவி மற்றும் பாதுகாப்பு',
      icon: Users,
      color: 'purple'
    }
  ];

  const emergencyTips = [
    'அவசரகாலத்தில் அமைதியாக இருங்கள்',
    '108 அழைத்து உங்கள் இருப்பிடத்தை தெளிவாக சொல்லுங்கள்',
    'நோயாளியின் அடிப்படை வாழ்க்கை அறிகுறிகளை சரிபார்க்கவும்',
    'முக்கிய மருந்துகள் மற்றும் மருத்துவ பதிவுகளை தயார் வைக்கவும்',
    'அருகிலுள்ள மருத்துவமனையின் வழியை தெரிந்து வைக்கவும்'
  ];

  const handleCallEmergency = (number) => {
    window.open(`tel:${number}`);
  };

  const handleGetDirections = (hospital) => {
    if (hospital.location?.lat && hospital.location?.lng) {
      // Use coordinates if available
      const url = `https://www.google.com/maps/dir/?api=1&destination=${hospital.location.lat},${hospital.location.lng}`;
      window.open(url, '_blank');
    } else if (hospital.tamilAddress || hospital.address) {
      // Fallback to address search
      const address = encodeURIComponent(hospital.tamilAddress || hospital.address);
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${address}`, '_blank');
    } else if (hospital.tamilName) {
      // Last resort: search by name
      window.open(`https://www.google.com/maps/search/${encodeURIComponent(hospital.tamilName)}`, '_blank');
    }
  };

  const handleShowOnMap = (hospital) => {
    if (hospital.location?.lat && hospital.location?.lng) {
      setMapCenter([hospital.location.lat, hospital.location.lng]);
      setShowMap(true);
      // Scroll to map
      setTimeout(() => {
        document.querySelector('.map-view-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  };


  return (
    <div className="emergency-page">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">
            <span className="tamil-title">அவசர சேவை</span>
          </h1>
          <p className="page-description">
            <span className="tamil-text">அவசரகாலத்தில் உடனடி உதவி பெறுங்கள்</span>
          </p>
        </div>

        {/* Emergency Numbers */}
        <div className="emergency-numbers-section">
          <h2 className="section-title">
            <span className="tamil-title">அவசரகால எண்கள்</span>
          </h2>
          <div className="emergency-numbers-grid">
            {emergencyNumbers.map((emergency, index) => {
              const Icon = emergency.icon;
              return (
                <div key={index} className={`emergency-number-card ${emergency.color}`}>
                  <div className="emergency-icon">
                    <Icon size={32} />
                  </div>
                  <div className="emergency-info">
                    <h3 className="emergency-name">{emergency.name}</h3>
                    <p className="emergency-description">{emergency.description}</p>
                    <div className="emergency-number">{emergency.number}</div>
                  </div>
                  <button
                    className="call-button"
                    onClick={() => handleCallEmergency(emergency.number)}
                  >
                    <Phone size={20} />
                    <span className="tamil-text">அழைக்கவும்</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Emergency Actions */}
        <div className="quick-actions-section">
          <h2 className="section-title">
            <span className="tamil-title">விரைவான செயல்கள்</span>
          </h2>
          <div className="quick-actions-grid">
            <button
              className="quick-action-card primary"
              onClick={() => handleCallEmergency('108')}
            >
              <Truck size={48} />
              <h3 className="tamil-text">108 அழைப்பு</h3>
              <p className="tamil-text">அவசரகால சேவை</p>
            </button>
            
            <button
              className="quick-action-card secondary"
              onClick={handleRequestLocation}
            >
              <MapPin size={48} />
              <h3 className="tamil-text">இருப்பிடம் கண்டறியவும்</h3>
              <p className="tamil-text">உங்கள் இருப்பிடத்தை கண்டறியவும்</p>
            </button>
            
            <button
              className="quick-action-card tertiary"
              onClick={() => window.open('https://maps.google.com/?q=emergency+hospital')}
            >
              <Navigation size={48} />
              <h3 className="tamil-text">மருத்துவமனை வழி</h3>
              <p className="tamil-text">அருகிலுள்ள மருத்துவமனை</p>
            </button>
          </div>
        </div>

        {/* Nearby Hospitals */}
        <div className="hospitals-section">
          <div className="hospitals-header">
            <h2 className="section-title">
              <span className="tamil-title">அருகிலுள்ள மருத்துவமனைகள்</span>
            </h2>
            <div className="hospitals-actions">
              <button
                className={`btn ${showMap ? 'btn-primary' : 'btn-outline'} btn-sm`}
                onClick={() => setShowMap(!showMap)}
              >
                <MapIcon size={16} />
                <span className="tamil-text">{showMap ? 'பட்டியல்' : 'வரைபடம்'}</span>
              </button>
              {!authUserLocation && (
                <button
                  className="btn btn-outline btn-sm"
                  onClick={handleRequestLocation}
                >
                  <MapPin size={16} />
                  <span className="tamil-text">இருப்பிடம்</span>
                </button>
              )}
              {authUserLocation && (
                <button
                  className="btn btn-outline btn-sm"
                  onClick={handleRefreshLocation}
                  disabled={isLoadingHospitals}
                >
                  <RefreshCw size={16} className={isLoadingHospitals ? 'spinning' : ''} />
                  <span className="tamil-text">புதுப்பிக்க</span>
                </button>
              )}
            </div>
          </div>
          
          {isLoadingHospitals ? (
            <div className="loading-hospitals">
              <div className="spinner"></div>
              <span className="tamil-text">மருத்துவமனைகளைப் பெறுகிறது...</span>
            </div>
          ) : showMap && mapCenter ? (
            <div className="map-view-section">
              <MapContainer
                center={mapCenter}
                zoom={13}
                style={{ height: '500px', width: '100%', borderRadius: '12px' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <RecenterMap center={mapCenter} />
                
                {/* User location marker */}
                {authUserLocation && (
                  <Marker
                    position={[authUserLocation.latitude, authUserLocation.longitude]}
                    icon={userIcon}
                  >
                    <Popup>
                      <div style={{ textAlign: 'center', padding: '8px' }}>
                        <strong className="tamil-text">உங்கள் இருப்பிடம்</strong>
                        <br />
                        <span style={{ fontSize: '12px' }}>Your Location</span>
                      </div>
                    </Popup>
                  </Marker>
                )}
                
                {/* Hospital markers */}
                {nearbyHospitals
                  .filter(h => h.location?.lat && h.location?.lng)
                  .map((hospital) => (
                    <Marker
                      key={hospital.id}
                      position={[hospital.location.lat, hospital.location.lng]}
                      icon={hospitalIcon}
                    >
                      <Popup>
                        <div style={{ minWidth: '200px' }}>
                          <h4 className="tamil-text" style={{ margin: '0 0 8px 0' }}>
                            {hospital.tamilName}
                          </h4>
                          {hospital.distance && (
                            <p style={{ margin: '4px 0', fontSize: '14px' }}>
                              📍 {hospital.distance} km away
                            </p>
                          )}
                          {hospital.tamilAddress && (
                            <p className="tamil-text" style={{ margin: '4px 0', fontSize: '12px' }}>
                              {hospital.tamilAddress}
                            </p>
                          )}
                          {hospital.phone && (
                            <p style={{ margin: '4px 0', fontSize: '12px' }}>
                              📞 {hospital.phone}
                            </p>
                          )}
                          <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
                            <button
                              onClick={() => handleCallEmergency(hospital.phone)}
                              style={{
                                flex: 1,
                                padding: '6px',
                                background: '#10b981',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                              }}
                            >
                              📞 Call
                            </button>
                            <button
                              onClick={() => handleGetDirections(hospital)}
                              style={{
                                flex: 1,
                                padding: '6px',
                                background: '#2563eb',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                              }}
                            >
                              🧭 Navigate
                            </button>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
              </MapContainer>
            </div>
          ) : (
            <div className="hospitals-grid">
              {nearbyHospitals.map((hospital) => (
                <div key={hospital.id} className="hospital-card">
                  <div className="hospital-header">
                    <div className="hospital-info">
                      <h3 className="hospital-name tamil-text">{hospital.tamilName}</h3>
                      {hospital.rating && (
                        <div className="hospital-rating">
                          <Star size={16} />
                          <span>{hospital.rating}</span>
                        </div>
                      )}
                    </div>
                    <div className="hospital-distance">
                      <MapPin size={16} />
                      <span>{hospital.distance ? `${hospital.distance} km` : 'தூரம் கணக்கிடப்படவில்லை'}</span>
                    </div>
                  </div>
                  
                  <div className="hospital-details">
                    <div className="hospital-address">
                      <MapPin size={16} />
                      <span className="tamil-text">{hospital.tamilAddress}</span>
                    </div>
                    
                    <div className="hospital-phone">
                      <Phone size={16} />
                      <span>{hospital.phone}</span>
                    </div>
                    
                      {hospital.specialties && hospital.specialties.length > 0 && (
                        <div className="hospital-specialties">
                          <h4 className="tamil-text">சிறப்புகள்:</h4>
                          <div className="specialties-list">
                            {hospital.specialties.map((specialty, index) => (
                              <span key={index} className="specialty-tag tamil-text">
                                {specialty.tamil}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                  
                  <div className="hospital-actions">
                    {hospital.phone && (
                      <button
                        className="action-button call"
                        onClick={() => handleCallEmergency(hospital.phone)}
                      >
                        <Phone size={16} />
                        <span className="tamil-text">அழைக்கவும்</span>
                      </button>
                    )}
                    <button
                      className="action-button directions"
                      onClick={() => handleGetDirections(hospital)}
                    >
                      <Navigation size={16} />
                      <span className="tamil-text">வழி</span>
                    </button>
                    {hospital.location?.lat && hospital.location?.lng && (
                      <button
                        className="action-button map"
                        onClick={() => handleShowOnMap(hospital)}
                      >
                        <MapIcon size={16} />
                        <span className="tamil-text">வரைபடத்தில்</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Emergency Tips */}
        <div className="emergency-tips-section">
          <h2 className="section-title">
            <span className="tamil-title">அவசரகால குறிப்புகள்</span>
          </h2>
          <div className="tips-grid">
            {emergencyTips.map((tip, index) => (
              <div key={index} className="tip-card">
                <div className="tip-number">{index + 1}</div>
                <p className="tamil-text">{tip}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
      
      {/* Location Permission Modal */}
      {showLocationPermission && (
        <LocationPermission
          onLocationGranted={handleLocationGranted}
          onLocationDenied={handleLocationDenied}
          showSkip={true}
        />
      )}
    </div>
  );
};

export default Emergency;
