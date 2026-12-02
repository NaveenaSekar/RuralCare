import express from 'express';
import axios from 'axios';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   POST /api/emergency/hospitals
// @desc    Get nearby hospitals
// @access  Private
router.post('/hospitals', protect, async (req, res) => {
  try {
    const { latitude, longitude, radius = 5000 } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Location coordinates required' });
    }

    const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
    
    if (!GOOGLE_MAPS_API_KEY) {
      // Free fallback using OpenStreetMap Overpass API
      try {
        // Overpass QL to find hospitals within radius
        const query = `
          [out:json];
          node[amenity=hospital](around:${radius},${latitude},${longitude});
          out center;
        `;

        const overpassUrl = 'https://overpass-api.de/api/interpreter';
        const resp = await axios.post(overpassUrl, `data=${encodeURIComponent(query)}`, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 15000
        });

        const hospitals = (resp.data.elements || []).map(el => {
          const tags = el.tags || {};
          const addrParts = [
            tags['addr:street'],
            tags['addr:city'],
            tags['addr:state'],
            tags['addr:postcode']
          ].filter(Boolean);

          return {
            name: tags.name || 'Hospital',
            address: addrParts.join(', '),
            location: { lat: el.lat || el.center?.lat, lng: el.lon || el.center?.lon },
            osmId: el.id,
            source: 'openstreetmap'
          };
        });

        return res.json({
          success: true,
          hospitals,
          note: 'Data from OpenStreetMap Overpass (free fallback)'
        });
      } catch (e) {
        console.error('Overpass error:', e.message);
        return res.json({
          success: true,
          hospitals: [],
          note: 'Overpass fallback failed; no results. Try again later or configure Google Maps API.'
        });
      }
    }

    // Call Google Places API
    const response = await axios.get(
      `https://maps.googleapis.com/maps/api/place/nearbysearch/json`,
      {
        params: {
          location: `${latitude},${longitude}`,
          radius,
          type: 'hospital',
          key: GOOGLE_MAPS_API_KEY
        }
      }
    );

    const hospitals = response.data.results.map(place => ({
      name: place.name,
      address: place.vicinity,
      location: place.geometry.location,
      placeId: place.place_id,
      rating: place.rating,
      isOpen: place.opening_hours?.open_now
    }));

    res.json({ success: true, hospitals });
  } catch (error) {
    console.error('Hospital search error:', error);
    res.status(500).json({ error: 'Error fetching nearby hospitals' });
  }
});

// @route   POST /api/emergency/ambulance
// @desc    Request ambulance (mock)
// @access  Private
router.post('/ambulance', protect, async (req, res) => {
  try {
    const { latitude, longitude, emergencyType, notes } = req.body;

    // In production, integrate with actual ambulance service API
    const requestId = `EMR${Date.now()}`;

    res.json({
      success: true,
      message: 'Ambulance request sent successfully',
      requestId,
      estimatedTime: '10-15 minutes',
      emergencyNumber: '108'
    });
  } catch (error) {
    res.status(500).json({ error: 'Error requesting ambulance' });
  }
});

export default router;
