import React, { useMemo, useRef, useState } from 'react';
import { View, Text, Dimensions, FlatList, Image } from 'react-native';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';

import { useTheme } from '../contexts/ThemeContext';
import MapViewComponent from '../components/MapViewComponent';
import { SearchBar } from '../components/SearchBar';

const HomeScreen = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const { theme } = useTheme();
    const bottomSheetRef = useRef<BottomSheet>(null);
    const snapPoints = useMemo(() => ['50%', '100%'], []);

    const recentPlaces = [
        {
            title: 'TVS - Suryapratap Automobiles, Thanisandra',
            subtitle:
                'TVS - Suryapratap Automobiles, Thanisandra Main Road, adjacent to A2B Restaurant, 5th Block',
        },
        {
            title: 'Maruthi Layout, Dasarahalli, Bengaluru',
            subtitle:
                'Maruthi Layout, Dasarahalli, Bengaluru, Karnataka, India',
        },
        {
            title: 'Zinc Unisex Salon, Balaji Layout, Bhuvaneshwari Nagar',
            subtitle:
                'Zinc Unisex Salon, Balaji Layout, Bhuvaneshwari Nagar, Dasarahalli, Bengaluru, Karnataka, India',
        },
    ];

    const exploreOptions = [
        { title: 'Parcel', icon: 'https://cdn-icons-png.flaticon.com/128/2420/2420464.png' },
        { title: 'Auto', icon: 'https://cdn-icons-png.flaticon.com/128/1048/1048339.png' },
        { title: 'Cab Non AC', icon: 'https://cdn-icons-png.flaticon.com/128/1048/1048339.png' },
        { title: 'Auto Seat Share', icon: 'https://cdn-icons-png.flaticon.com/128/1048/1048339.png' },
    ];

    return (
        <View className="flex-1 bg-gray-100">
            <MapViewComponent />

            <BottomSheet
                ref={bottomSheetRef}
                index={1}
                snapPoints={snapPoints}
                enablePanDownToClose={false}
                backgroundStyle={{
                    backgroundColor: theme === 'dark' ? '#1f2937' : '#fff',
                    borderTopLeftRadius: 20,
                    borderTopRightRadius: 20,
                }}
                handleIndicatorStyle={{
                    backgroundColor: theme === 'dark' ? '#9ca3af' : '#d1d5db',
                }}
            >
                <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 20 }}>
                    {/* Top Row with Menu + Search */}
                    <View className="flex-row items-center px-4 mt-2">
                        <View className="w-10 h-10 rounded-full bg-white items-center justify-center shadow">
                            {/* <Ionicons name="menu" size={22} color="#000" /> */}
                        </View>
                        <View className="flex-1 ml-3">
                            <SearchBar value={searchQuery} onChangeText={setSearchQuery} />
                        </View>
                    </View>

                    {/* Recent Places */}
                    <View className="mt-4">
                        {recentPlaces.map((item, idx) => (
                            <View
                                key={idx}
                                className="flex-row items-start px-4 py-3 border-b border-gray-200"
                            >
                                {/* <Ionicons
                  name="time-outline"
                  size={20}
                  color="#6b7280"
                  style={{ marginTop: 2 }}
                /> */}
                                <View className="flex-1 ml-3">
                                    <Text className="text-gray-900 font-medium">{item.title}</Text>
                                    <Text className="text-gray-500 text-sm">{item.subtitle}</Text>
                                </View>
                                {/* <Ionicons name="heart-outline" size={20} color="#9ca3af" /> */}
                            </View>
                        ))}
                    </View>

                    {/* Explore Section */}
                    <View className="mt-5 px-4">
                        <View className="flex-row justify-between items-center">
                            <Text className="text-base font-semibold">Explore</Text>
                            <Text className="text-blue-500">View All</Text>
                        </View>
                        <FlatList
                            data={exploreOptions}
                            keyExtractor={(item) => item.title}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            renderItem={({ item }) => (
                                <View className="mr-4 mt-3">
                                    <View className="w-20 h-20 rounded-xl bg-gray-100 items-center justify-center">
                                        <Image
                                            source={{ uri: item?.icon }}
                                            resizeMode="contain"
                                            className="w-12 h-12"
                                        />
                                    </View>
                                    <Text className="text-center text-sm mt-1">{item.title}</Text>
                                </View>
                            )}
                        />
                    </View>

                    {/* Branding Section */}
                    <View className="mt-6 px-4 items-center">
                        <Text className="text-2xl font-semibold text-gray-400">#goRapido</Text>
                        <Text className="mt-1">🇮🇳 Made for India</Text>
                        <Text className="mt-1">❤️ Crafted in Bengaluru</Text>
                    </View>
                </BottomSheetScrollView>
            </BottomSheet>
        </View>
    );
};

export default HomeScreen;
