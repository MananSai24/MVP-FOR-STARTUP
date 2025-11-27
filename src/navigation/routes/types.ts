import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import ROUTES from './ROUTES';

export type RootStackParamList = {
  [ROUTES.ROOT]: undefined;
  [ROUTES.LOGIN]: undefined;
  [ROUTES.SIGNUP]: undefined;
  [ROUTES.HOME]: undefined;
  [ROUTES.RIDE_DETAILS]: { rideId: string };
  [ROUTES.SEARCH]: undefined;
  [ROUTES.SELECT_RIDE]: undefined;
  [ROUTES.RIDE_TRACKING]: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;