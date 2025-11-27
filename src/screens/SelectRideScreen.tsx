import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Image,
  Animated,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import Ionicons from '@react-native-vector-icons/ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';

const { height, width } = Dimensions.get('window');

const GOOGLE_API_KEY = 'AIzaSyB56hD3Yx1kH-FwazeME8oOgsr0sSOwczc';
const BACKEND_URL = 'http://localhost:3000'; // Replace with your backend URL

interface LatLng {
  latitude: number;
  longitude: number;
}

interface RouteSegment {
  coordinates: LatLng[];
  color: string;
}

interface Ride {
  id: string;
  key: string;
  name: string;
  capacity: number;
  icon: string;
  price?: string;
  distance?: string;
  dropETA?: string;
  eta?: string;
}

interface TrafficSummary {
  normalKm: number;
  slowKm: number;
  jamKm: number;
  weightedMultiplier: number;
}

interface CarMarker {
  coordinate: LatLng;
  icon: string;
  key: string;
}

// decode polyline
function decodePolyline(encoded: string): LatLng[] {
  let index = 0, lat = 0, lng = 0;
  const poly: LatLng[] = [];
  while (index < encoded.length) {
    let shift = 0, result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    let dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;
    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    let dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;
    poly.push({ latitude: lat * 1e-5, longitude: lng * 1e-5 });
  }
  return poly;
}

// Haversine distance (km)
function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371; // km
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const aa = sinDLat * sinDLat + sinDLon * sinDLon * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
  return R * c;
}

// traffic severity multipliers
const TRAFFIC_MULTIPLIERS = {
  NORMAL: 1.0,
  SLOW: 1.15,
  TRAFFIC_JAM: 1.4,
};

const SelectRideScreen = ({ route }: { route: any }) => {
  const { currentLocation, dropLocation } = route.params;
  const navigation = useNavigation();
  const mapRef = useRef<MapView>(null);
  const [routeSegments, setRouteSegments] = useState<RouteSegment[]>([]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [distanceKm, setDistanceKm] = useState<number>(0);
  const [durationMin, setDurationMin] = useState<number>(0);
  const [trafficSummary, setTrafficSummary] = useState<TrafficSummary | null>(null);
  const [initialCoords, setInitialCoords] = useState<LatLng[] | null>(null);
  const [selectedRideId, setSelectedRideId] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [rideId, setRideId] = useState<string | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const pickupCoords: LatLng = {
    latitude: currentLocation.lat,
    longitude: currentLocation.lng,
  };
  const dropCoords: LatLng = {
    latitude: dropLocation.lat,
    longitude: dropLocation.lng,
  };

  const carMarkers: CarMarker[] = [
    {
      coordinate: {
        latitude: pickupCoords.latitude + 0.001,
        longitude: pickupCoords.longitude - 0.001,
      },
      icon: 'https://rapido-app-assets-staging.storage.googleapis.com/baa331808b70d22c33bdcb6e96c3a104_1738146204279.webp',
      key: 'car1',
    },
    {
      coordinate: {
        latitude: dropCoords.latitude - 0.001,
        longitude: dropCoords.longitude + 0.001,
      },
      icon: 'https://rapido-app-assets-staging.storage.googleapis.com/ed7c8d4653fee97d2cd5c76f00871d72_1738146343883.webp',
      key: 'car2',
    },
  ];

  useEffect(() => {
    const fetchRoute = async () => {
      const body = {
        origin: { location: { latLng: { latitude: pickupCoords.latitude, longitude: pickupCoords.longitude } } },
        destination: { location: { latLng: { latitude: dropCoords.latitude, longitude: dropCoords.longitude } } },
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE',
        extraComputations: ['TRAFFIC_ON_POLYLINE'],
        polylineQuality: 'HIGH_QUALITY',
        polylineEncoding: 'ENCODED_POLYLINE',
      };

      try {
        const response = await axios.post(
          'https://routes.googleapis.com/directions/v2:computeRoutes',
          body,
          {
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': GOOGLE_API_KEY,
              'X-Goog-FieldMask': 'routes.travelAdvisory.speedReadingIntervals,routes.legs.steps.polyline.encodedPolyline,routes.legs.duration,routes.legs.distanceMeters',
            },
          },
        );

        if (!response.data.routes || response.data.routes.length == 0) {
          throw new Error('No routes found');
        }

        const routeData: any = response.data.routes[0];
        let allPoints: LatLng[] = [];
        if (routeData.legs && routeData.legs[0].steps && routeData.legs[0].steps.length) {
          routeData.legs[0].steps.forEach((step: any) => {
            const enc = step.polyline?.encodedPolyline || step.polyline?.points || null;
            if (enc) {
              const points = decodePolyline(enc);
              allPoints = allPoints.concat(points);
            } 
          });
        }

        if (allPoints.length == 0) {
          allPoints = [pickupCoords, dropCoords];
        }

        let totalKm = 0;
        for (let i = 0; i < allPoints.length - 1; i++) {
          totalKm += haversineKm(allPoints[i], allPoints[i + 1]);
        }

        let totalSec: number | null = null;
        if (routeData.legs && routeData.legs[0]) {
          const leg = routeData.legs[0];
          if (typeof leg.duration == 'number') totalSec = leg.duration;
          else if (leg.duration && typeof leg.duration.seconds == 'number') totalSec = leg.duration.seconds;
          else if (typeof leg.durationSeconds == 'number') totalSec = leg.durationSeconds;
          else if (leg.duration && typeof leg.duration.value == 'number') totalSec = leg.duration.value;
        }
        if (!totalSec) {
          const avgSpeedKmh = 30;
          totalSec = (totalKm / avgSpeedKmh) * 3600;
        }

        const totalMin = Math.round(totalSec / 60);

        const segments: RouteSegment[] = [];
        const intervals: any[] = routeData.travelAdvisory?.speedReadingIntervals || [];
        let startIndex = 0;
        const severityLengths = { NORMAL: 0, SLOW: 0, TRAFFIC_JAM: 0, UNKNOWN: 0 };

        intervals.forEach(interval => {
          const endIndex = interval.endPolylinePointIndex;
          const segPoints = allPoints.slice(startIndex, Math.min(endIndex + 1, allPoints.length));
          let color: string;
          switch (interval.speed) {
            case 'NORMAL': color = '#1E90FF'; severityLengths.NORMAL += computeSegmentKm(segPoints); break;
            case 'SLOW': color = '#FFA500'; severityLengths.SLOW += computeSegmentKm(segPoints); break;
            case 'TRAFFIC_JAM': color = '#FF0000'; severityLengths.TRAFFIC_JAM += computeSegmentKm(segPoints); break;
            default: color = '#1E90FF'; severityLengths.UNKNOWN += computeSegmentKm(segPoints);
          }
          if (segPoints.length > 1) segments.push({ coordinates: segments, color });
          startIndex = endIndex;
        });

        if (startIndex < allPoints.length - 1) {
          const rem = allPoints.slice(startIndex);
          if (rem.length > 1) segments.push({ coordinates: rem, color: '#1E90FF' });
        }

        if (segments.length === 0) segments.push({ coordinates: allPoints, color: '#1E90FF' });

        setRouteSegments(segments);
        setInitialCoords(allPoints.length > 0 ? allPoints : [pickupCoords, dropCoords]);
        setDistanceKm(Number(totalKm.toFixed(2)));
        setDurationMin(totalMin);

        const totalLen = (severityLengths.NORMAL || 0) + (severityLengths.SLOW || 0) + (severityLengths.TRAFFIC_JAM || 0) + (severityLengths.UNKNOWN || 0) || totalKm;
        const weightedMultiplier = (
          (severityLengths.NORMAL || 0) * TRAFFIC_MULTIPLIERS.NORMAL +
          (severityLengths.SLOW || 0) * TRAFFIC_MULTIPLIERS.SLOW +
          (severityLengths.TRAFFIC_JAM || 0) * TRAFFIC_MULTIPLIERS.TRAFFIC_JAM +
          (severityLengths.UNKNOWN || 0) * TRAFFIC_MULTIPLIERS.NORMAL
        ) / (totalLen || 1);

        setTrafficSummary({
          normalKm: Number((severityLengths.NORMAL || 0).toFixed(2)),
          slowKm: Number((severityLengths.SLOW || 0).toFixed(2)),
          jamKm: Number((severityLengths.TRAFFIC_JAM || 0).toFixed(2)),
          weightedMultiplier: Number(weightedMultiplier.toFixed(2)),
        });

        const baseFixed: Record<string, number> = { auto: 20, cab_non_ac: 30, cab_ac: 40, cab_premium: 60 };
        const baseRatesPerKm: Record<string, number> = { auto: 12, cab_non_ac: 18, cab_ac: 22, cab_premium: 35 };

        const computedRides: Ride[] = [
          { id: '1', key: 'auto', name: 'Auto', capacity: 3, icon: 'https://rapido-app-assets-staging.storage.googleapis.com/baa331808b70d22c33bdcb6e96c3a104_1738146204279.webp' },
          { id: '2', key: 'cab_non_ac', name: 'Cab Non AC', capacity: 4, icon: 'https://rapido-app-assets-staging.storage.googleapis.com/dd03f189ce375502079087fa3688f981_1738146314270.webp' },
          { id: '3', key: 'cab_ac', name: 'Cab AC', capacity: 4, icon: 'https://rapido-app-assets-staging.storage.googleapis.com/ed7c8d4653fee97d2cd5c76f00871d72_1738146343883.webp' },
          { id: '4', key: 'cab_premium', name: 'Cab Premium', capacity: 4, icon: 'https://rapido-app-assets-staging.storage.googleapis.com/dd03f189ce375502079087fa3688f981_1738146314270.webp' },
        ].map(r => {
          const fareRaw = baseFixed[r.key] + totalKm * (baseRatesPerKm[r.key] || 20) * weightedMultiplier;
          const fare = Math.max(Math.round(fareRaw), baseFixed[r.key] + 10);
          const etaToPickup = Math.max(1, Math.round(totalMin / 6));
          return { ...r, price: `₹${fare}`, distance: `${totalKm.toFixed(2)} km`, dropETA: `Drop in ${totalMin} min`, eta: `${etaToPickup} min away` };
        });

        setRides(computedRides);
      } catch (error: unknown) {
        console.error('Error fetching route:', error);
        setRouteSegments([{ coordinates: [pickupCoords, dropCoords], color: '#1E90FF' }]);
        setInitialCoords([pickupCoords, dropCoords]);
        const fallbackKm = Math.max(0.1, haversineKm(pickupCoords, dropCoords));
        setDistanceKm(Number(fallbackKm.toFixed(2)));
        setDurationMin(Math.round((fallbackKm / 30) * 60));
        setRides([{ id: '1', key: 'auto', name: 'Auto', capacity: 3, price: '₹56', distance: `${fallbackKm.toFixed(2)} km`, dropETA: `Drop in ${Math.round((fallbackKm / 30) * 60)} min`, eta: '2 min away', icon: 'https://rapido-app-assets-staging.storage.googleapis.com/baa331808b70d22c33bdcb6e96c3a104_1738146204279.webp' }]);
      }
    };

    function computeSegmentKm(segPoints: LatLng[]): number {
      let s = 0;
      for (let i = 0; i < segPoints.length - 1; i++) {
        s += haversineKm(segPoints[i], segPoints[i + 1]);
      }
      return s;
    }

    fetchRoute();
  }, [pickupCoords.latitude, pickupCoords.longitude, dropCoords.latitude, dropCoords.longitude]);

   (() => {
    if (mapRef.current) {
      if (routeSegments.length > 0) {
        const allCoords = routeSegments.flatMap(seg => seg.coordinates);
        if (allCoords.length > 0) {
          mapRef.current.fitToCoordinates(allCoords, {
            edgePadding: { top: 30, right: 20, bottom: 120, left: 20 },
            animated: true,
          });
        }
      } else {
        mapRef.current.fitToCoordinates([pickupCoords, dropCoords], {
          edgePadding: { top: 30, right: 20, bottom: 120, left: 20 },
          animated: true,
        });
      }
    }
  }, [routeSegments]);

  const resetMapView = () => {
    if (mapRef.current && initialCoords) {
      mapRef.current.fitToCoordinates(initialCoords, {
        edgePadding: { top: 30, right: 20, bottom: 120, left: 20 },
        animated: true,
      });
    }
  };

  const startSearch = async () => {
    if (!selectedRideId) {
      alert('Please select a ride type');
      return;
    }
    setIsSearching(true);
    Animated.loop(
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      })
    ).start();

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        setIsSearching(false);
        progressAnim.stopAnimation(() => progressAnim.setValue(0));
        navigation.navigate("Login");
        return;
      }
      const response = await axios.post(
        `http://localhost:3000/api/rides`,
        {
          pickupLocation: pickupCoords,
          dropLocation: dropCoords,
          rideType: rides.find(r => r.id == selectedRideId)?.key,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
     // setRideId(response.data.ride._id);
    } catch (error: unknown) {
      console.error('Error creating ride:', (error as any).response?.data || (error as any).message);
      setIsSearching(false);
      progressAnim.stopAnimation(() => progressAnim.setValue(0));
      alert('Failed to book ride: ' + ((error as any).response?.data?.message || (error as any).message));
    }
  };

  const stopSearch = () => {
    setIsSearching(false);
    progressAnim.stopAnimation(() => progressAnim.setValue(0));
  };



  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, width],
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ flex: 1 }}>
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={{
            latitude: pickupCoords.latitude,
            longitude: pickupCoords.longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
          maxZoomLevel={19}
        >
          <Marker coordinate={pickupCoords} pinColor="green" title="Pickup" />
          <Marker coordinate={dropCoords} pinColor="red" title="Drop" />
          {routeSegments.map((seg, index) => (
            <Polyline
              key={index}
              coordinates={seg.coordinates}
              strokeColor={seg.color}
              strokeWidth={4}
            />
          ))}
          {carMarkers.map((car) => (
            <Marker
              key={car.key}
              coordinate={car.coordinate}
              title="Nearby Vehicle"
            >
              <Image
                source={{ uri: car.icon }}
                style={{ height: 30, width: 30, resizeMode: 'contain' }}
              />
            </Marker>
          ))}
        </MapView>
        <TouchableOpacity
          className="absolute top-4 right-4 bg-white p-2 rounded-full shadow-md active:opacity-75"
          onPress={resetMapView}
        >
          <Ionicons name="map" size={24} color="#1E90FF" />
        </TouchableOpacity>
      </View>

      {isSearching && (
        <View style={{ height: 4, backgroundColor: '#fff', overflow: 'hidden', width: width }}>
          <Animated.View
            style={{
              height: 4,
              width: progressWidth,
              backgroundColor: '#FFC107',
              position: 'absolute',
            }}
          />
        </View>
      )}

      <View className="h-[48%] bg-white rounded-t-3xl shadow-lg">
        <View className="flex-row justify-between items-center px-4 py-3 bg-white rounded-t-3xl border-b border-gray-200">
          <View>
            <Text className="text-md font-bold text-gray-800">
              {distanceKm} km • {durationMin} min
            </Text>
            <Text className="text-sm text-gray-500 mt-1">
              {trafficSummary
                ? `Traffic: ${trafficSummary.normalKm}km free • ${trafficSummary.slowKm}km slow • ${trafficSummary.jamKm}km jam`
                : 'Traffic info unavailable'}
            </Text>
          </View>
          <View>
            <Text style={{ color: '#6b7280' }}>Sort</Text>
          </View>
        </View>

        <FlatList
          data={rides}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => setSelectedRideId(item.id)}
              className={`flex-row items-center px-4 py-4 bg-white border-b border-gray-100 active:opacity-75 rounded-lg
                ${selectedRideId ==   item.id ? 'border border-gray-400' : 'border-0'}`}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Image
                  source={{ uri: item.icon }}
                  className="w-12 h-12 rounded-md mr-3"
                />
                <View>
                  <Text className="text-lg font-semibold text-gray-800">
                    {item.name}
                  </Text>
                  <Text className="text-sm text-gray-500">
                    {item.capacity} seats • {item.dropETA}
                  </Text>
                  <Text className="text-sm font-medium text-gray-600 mt-1">
                    {item.distance}
                  </Text>
                </View>
              </View>
              <Text style={{ fontWeight: 'bold', fontSize: 16 }}>
                {item.price}
              </Text>
            </TouchableOpacity>
          )}
        />

        <View className="px-4 pt-2 pb-4">
          <TouchableOpacity className="flex-row items-center py-3 bg-gray-50 rounded-lg shadow-sm active:opacity-75">
            <Ionicons
              name="cash-outline"
              size={20}
              color="#22c55e"
              className="ml-4"
            />
            <Text className="ml-3 text-base font-medium text-gray-800">
              Cash
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className={`mt-2 ${isSearching ? 'bg-gray-300' : 'bg-yellow-400'} py-3 rounded-lg shadow-md active:opacity-75`}
            onPress={isSearching ? stopSearch : startSearch}
            disabled={false}
          >
            <Text className="text-lg font-bold text-center text-gray-800">
              {isSearching ? 'Cancel Search' : 'Book Ride'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default SelectRideScreen;