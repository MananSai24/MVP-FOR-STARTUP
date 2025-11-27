import React from 'react';
import MapView, { Marker } from 'react-native-maps';
import { View } from 'react-native';

const MapViewComponent = () => {
  return (
    <View className='flex-1'>
      <MapView
       style={{ flex: 1, height: "100%" }}
        className="w-full h-full"
        initialRegion={{
          latitude: 13.0288,
          longitude: 77.5900,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
      >
        <Marker coordinate={{ latitude: 13.0288, longitude: 77.5900 }} />
      </MapView>
    </View>
  );
};

export default MapViewComponent;
 