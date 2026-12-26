
import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import PatientForm from './screens/PatientForm';

const Stack = createNativeStackNavigator();

function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="PatientForm">
        <Stack.Screen
          name="PatientForm"
          component={PatientForm}
          options={{title: 'Clinic Voice Form'}}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;
