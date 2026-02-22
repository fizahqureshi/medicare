import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/SplashScreen';
import SignupScreen from '../screens/SignupScreen';
import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import BookAppointmentScreen from '../screens/BookAppointmentScreen';
import UpcomingAppointmentsScreen from '../screens/UpcomingAppointmentsScreen';
import AppointmentHistoryScreen from '../screens/AppointmentHistoryScreen';
import MedicalRecordsScreen from '../screens/MedicalRecordsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import EmergencyContactScreen from '../screens/EmergencyContactScreen';
import HealthAlertsScreen from '../screens/HealthAlertsScreen';
import MedicineScheduleScreen from '../screens/MedicineScheduleScreen';
import BodyMetricsScreen from '../screens/BodyMetricsScreen';
import DailyChecklistScreen from '../screens/DailyChecklistScreen';
import FAQsScreen from '../screens/FAQsScreen';
import AIConsultScreen from '../screens/AIConsultScreen';

const Stack = createNativeStackNavigator();

function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{
        headerShown: false,
        animation: 'fade_from_bottom',
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="BookAppointment" component={BookAppointmentScreen} />
      <Stack.Screen name="UpcomingAppointments" component={UpcomingAppointmentsScreen} />
      <Stack.Screen name="AppointmentHistory" component={AppointmentHistoryScreen} />
      <Stack.Screen name="MedicalRecords" component={MedicalRecordsScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EmergencyContact" component={EmergencyContactScreen} />
      <Stack.Screen name="HealthAlerts" component={HealthAlertsScreen} />
      <Stack.Screen name="MedicineSchedule" component={MedicineScheduleScreen} />
      <Stack.Screen name="BodyMetrics" component={BodyMetricsScreen} />
      <Stack.Screen name="DailyChecklist" component={DailyChecklistScreen} />
      <Stack.Screen name="FAQs" component={FAQsScreen} />
      <Stack.Screen name="AIConsult" component={AIConsultScreen} />
    </Stack.Navigator>
  );
}

export default AppNavigator;