import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import './global.css';
import ComposeProviders from './src/components/ComposeProviders';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { AuthProvider } from './src/contexts/AuthContext';
import RootNavigator from './src/navigation/navigators/RootNavigator';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'; // Import QueryClient and QueryClientProvider

// Create a QueryClient instance
const queryClient = new QueryClient();

const App: React.FC = () => (
  <GestureHandlerRootView>
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ComposeProviders components={[ThemeProvider, AuthProvider]}>
          <RootNavigator />
        </ComposeProviders>
      </QueryClientProvider>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

export default App;