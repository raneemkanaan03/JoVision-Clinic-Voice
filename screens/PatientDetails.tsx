
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

function PatientDetails({route, navigation}: any) {
  const patient = route.params.patient;

  const deletePatient = () => {
    Alert.alert(
      'Delete Patient',
      'Are you sure you want to delete this record?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem(`record_${patient.timestamp}`);
              Alert.alert('Success', 'Patient record deleted');
              navigation.goBack();
            } catch (error) {
              Alert.alert('Error', 'Could not delete patient');
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Patient Details</Text>

      <View style={styles.card}>
        <Text style={styles.heading}>Patient Information</Text>

        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{patient.name}</Text>

        <Text style={styles.label}>Age</Text>
        <Text style={styles.value}>
          {patient.age || 'Not provided'}
        </Text>

        <Text style={styles.label}>Chief Complaint</Text>
        <Text style={styles.value}>{patient.complaint}</Text>

        <Text style={styles.label}>Diagnosis</Text>
        <Text style={styles.value}>
          {patient.diagnosis || 'Not provided'}
        </Text>

        <Text style={styles.label}>Prescription</Text>
        <Text style={styles.value}>
          {patient.prescription || 'Not provided'}
        </Text>

        <Text style={styles.label}>Notes</Text>
        <Text style={styles.value}>
          {patient.notes || 'No notes'}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}>
        <Text style={styles.buttonText}>Back to Records</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={deletePatient}>
        <Text style={styles.buttonText}>Delete Patient</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#F4F7FA',
    flexGrow: 1,
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#174568',
    textAlign: 'center',
    marginBottom: 20,
  },
  card: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    elevation: 3,
  },
  heading: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#174568',
    marginBottom: 15,
  },
  label: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#174568',
    marginTop: 12,
  },
  value: {
    fontSize: 16,
    color: '#333333',
    marginTop: 5,
  },
  backButton: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  deleteButton: {
    backgroundColor: '#E53935',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default PatientDetails;
