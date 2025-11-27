import React, { useEffect } from 'react';
import { NavigationContainer, NavigationState } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { parseAndLogRoute, navigationRef, setIsNavigationReady } from '../Navigation';
import ROUTES from '../routes/ROUTES';
import HomeScreen from '../../screens/HomeScreen';
import { useTheme } from '../../contexts/ThemeContext';
import Logger from '../../utils/logger';
import SearchScreen from '../../screens/SearchScreen';
import SelectRideScreen from '../../screens/SelectRideScreen';

const Stack = createNativeStackNavigator();

const RootNavigator: React.FC = () => {
  const { navigationTheme } = useTheme();

  const handleStateChange = (state: NavigationState | undefined) => {
    Logger.info('Navigation state changed', { state });
    parseAndLogRoute(state);
  };

  useEffect(() => {
    if (navigationRef.current?.isReady()) {
      Logger.info('Navigation is ready');
    }
  }, []);

  useEffect(() => {
    Logger.info('RootNavigator rendered');
  }, []);

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme}
      onStateChange={handleStateChange}
      onReady={setIsNavigationReady}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {/* Directly go to Home flow */}
        <Stack.Screen name={ROUTES.HOME} component={HomeScreen} />
        <Stack.Screen name={ROUTES.SEARCH} component={SearchScreen} />
        <Stack.Screen name={ROUTES.SELECT_RIDE} component={SelectRideScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
