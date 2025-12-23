import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import LoginPage from './src/components/LoginPage';
import StudentPortal from './src/components/StudentPortal';
import RecruiterPortal from './src/components/RecruiterPortal';
import UniversityPortal from './src/components/UniversityPortal';
import { User } from './src/types';

const Stack = createStackNavigator();

export default function App() {
  const [user, setUser] = useState<User | null>(null);

  const handleLogin = (userData: User) => {
    setUser(userData);
  };

  const handleLogout = () => {
    setUser(null);
  };

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >
        {!user ? (
          <Stack.Screen name="Login">
            {props => <LoginPage {...props} onLogin={handleLogin} />}
          </Stack.Screen>
        ) : (
          <>
            {user.accessType === 'student' && (
              <Stack.Screen name="StudentPortal">
                {props => <StudentPortal {...props} user={user} onLogout={handleLogout} />}
              </Stack.Screen>
            )}
            {user.accessType === 'recruiter' && (
              <Stack.Screen name="RecruiterPortal">
                {props => <RecruiterPortal {...props} user={user} onLogout={handleLogout} />}
              </Stack.Screen>
            )}
            {user.accessType === 'university' && (
              <Stack.Screen name="UniversityPortal">
                {props => <UniversityPortal {...props} user={user} onLogout={handleLogout} />}
              </Stack.Screen>
            )}
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
