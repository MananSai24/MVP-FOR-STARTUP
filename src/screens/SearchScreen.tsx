import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    FlatList,
    TextInput,
    PermissionsAndroid,
    Platform,
} from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useNavigation, } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Geolocation from 'react-native-geolocation-service';
import axios from 'axios';
import ROUTES from '../navigation/routes/ROUTES';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type RootStackParamList = {
    Select: {
        currentLocation: { lat: number; lng: number };
        dropLocation: { lat: number; lng: number };
    };
    // Add other routes here as needed, e.g.:
    // Search: undefined;
    // Home: undefined;
    // etc.
};

interface Place {
    title: string;
    subtitle: string;
    placeId?: string;
}

const GOOGLE_API_KEY = 'AIzaSyB56hD3Yx1kH-FwazeME8oOgsr0sSOwczc';

const SearchScreen = () => {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const [dropLocation, setDropLocation] = useState('');
    const [suggestions, setSuggestions] = useState<Place[]>([]);
    const [pickupLocation, setPickupLocation] = useState<{
        lat: number;
        lng: number;
    } | null>(null);
    const [dropCoords, setDropCoords] = useState<{
        lat: number;
        lng: number;
    } | null>(null);

    // Request permission & get current location
    useEffect(() => {
        const requestLocationPermission = async () => {
            if (Platform.OS == 'android') {
                const granted = await PermissionsAndroid.request(
                    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
                );
                if (granted == PermissionsAndroid.RESULTS.GRANTED) {
                    getCurrentLocation();
                } else {
                    console.warn('Location permission denied');
                }
            } else {
                getCurrentLocation();
            }
        };

        const getCurrentLocation = () => {
            Geolocation.getCurrentPosition(
                pos => {
                    setPickupLocation({
                        lat: pos.coords.latitude,
                        lng: pos.coords.longitude,
                    });
                },
                err => console.error(err),
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
            );
        };

        requestLocationPermission();
    }, []);

    // Navigate automatically when both locations are set
    useEffect(() => {
        if (pickupLocation && dropCoords) {
            navigation.navigate(ROUTES.SELECT_RIDE, {
                currentLocation: pickupLocation,
                dropLocation: dropCoords,
            });
        }
    }, [pickupLocation, dropCoords, navigation])




    const recentPlaces: Place[] = [
        {
            title: 'PLAY ZONE SAHAKAR NAGAR (Shree Vayu Badminton Arena)',
            subtitle:
                'PLAY ZONE SAHAKAR NAGAR (Shree Vayu Badminton Arena) -- ಶ್ರೀ ವ್ಯು ಸಹಕಾರನಗರ...',
        },
        {
            title: 'TVS - Suryapratap Automobiles, Thanisandra',
            subtitle:
                'TVS - Suryapratap Automobiles, Thanisandra Main Road, adjacent to A2B Restaurant, 5th Block',
        },
        {
            title: 'Suryapratap Tvs',
            subtitle:
                'Suryapratap Tvs, Thanisandra Main Road, Devin Paradise Enclave, Yelahanka, Bengaluru',
        },
        {
            title: 'Maruthi Layout, Dasarahalli, Bengaluru',
            subtitle: 'Maruthi Layout, Dasarahalli, Bengaluru, Karnataka, India',
        },
    ];

    const fetchPlaces = async (text: string) => {
        if (!text) {
            setSuggestions([]);
            return;
        }
        try {
            const res = await axios.get(
                `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
                    text,
                )}&key=${GOOGLE_API_KEY}&components=country:in`,
            );
            if (res.data.predictions) {
                const places = res.data.predictions.map((p: any) => ({
                    title: p.structured_formatting.main_text,
                    subtitle: p.structured_formatting.secondary_text || '',
                    placeId: p.place_id,
                }));
                setSuggestions(places);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchPlaceCoordinates = async (placeId: string) => {
        try {
            const res = await axios.get(
                `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${GOOGLE_API_KEY}`,
            );
            const loc = res.data.result.geometry.location;
            setDropCoords({ lat: loc.lat, lng: loc.lng });
        } catch (err) {
            console.error(err);
        }
    };

    const renderPlace = ({ item }: { item: Place }) => (
        <TouchableOpacity
            onPress={() => {
                setDropLocation(item.title);
                setSuggestions([]);
                if (item.placeId) {
                    fetchPlaceCoordinates(item.placeId);
                }
            }}
            className="flex-row items-start px-4 py-3 border-b border-gray-200">
            <Ionicons
                name="time-outline"
                size={20}
                color="#6b7280"
                style={{ marginTop: 2 }}
            />
            <View className="flex-1 ml-3">
                <Text className="text-gray-900 font-medium" numberOfLines={1}>
                    {item.title}
                </Text>
                <Text className="text-gray-500 text-sm" numberOfLines={1}>
                    {item.subtitle}
                </Text>
            </View>
            <Ionicons name="heart-outline" size={20} color="#9ca3af" />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView className="flex-1 bg-white">
            {/* Header */}
            <View className="flex-row items-center px-4">
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color="black" />
                </TouchableOpacity>
            </View>

            {/* Location Card */}
            <View className="bg-gray-100 rounded-xl mx-4 mt-3 p-4">
                <View className="flex-row items-center mb-3">
                    <Ionicons name="ellipse" size={16} color="green" />
                    <Text className="ml-3 text-gray-900 font-medium">
                        Your Current Location
                    </Text>
                </View>
                <View className="flex-row items-center">
                    <Ionicons name="ellipse" size={16} color="orange" />
                    <TextInput
                        placeholder="Drop Location"
                        placeholderTextColor="#9ca3af"
                        value={dropLocation}
                        onChangeText={text => {
                            setDropLocation(text);
                            fetchPlaces(text);
                        }}
                        className="ml-3 flex-1 text-gray-900"
                    />
                </View>
            </View>

            {/* Buttons Row */}
            <View className="flex-row justify-between mx-4 mt-3">
                <TouchableOpacity className="flex-row items-center border border-gray-300 rounded-full px-4 py-2">
                    <Ionicons name="location-outline" size={18} color="black" />
                    <Text className="ml-2 text-black">Select from map</Text>
                </TouchableOpacity>
                <TouchableOpacity className="flex-row items-center border border-gray-300 rounded-full px-4 py-2">
                    <Ionicons name="add" size={18} color="black" />
                    <Text className="ml-2 text-black">Add Stops</Text>
                </TouchableOpacity>
            </View>

            {/* Drop Suggestions */}
            <Text className="text-gray-500 mt-5 px-4">Drop Suggestions</Text>
            <FlatList
                data={suggestions.length > 0 ? suggestions : recentPlaces}
                keyExtractor={(_, index) => index.toString()}
                renderItem={renderPlace}
                showsVerticalScrollIndicator={false}
            />

            {/* Bottom Select From Map */}
            <TouchableOpacity className="flex-row items-center px-4 py-4 border-t border-gray-200">
                <Ionicons name="location-outline" size={20} color="blue" />
                <Text className="ml-2 text-blue-500 font-medium">Select From Map</Text>
            </TouchableOpacity>
        </SafeAreaView>
    );
};

export default SearchScreen;