
import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

function PatientDetails({route, navigation}: any) {
  const patient = route?.params?.patient;

  const [isDeleting, setIsDeleting] = useState(false);

  const deletePatient = () => {
    if (!patient || isDeleting) {
      return;
    }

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
              setIsDeleting(true);

              const recordKey = `record_${patient.timestamp}`;

              const savedRecord =
                await AsyncStorage.getItem(recordKey);

              if (!savedRecord) {
                Alert.alert(
                  'Notice',
                  'Patient record was not found.',
                );
                navigation.goBack();
                return;
              }

              await AsyncStorage.removeItem(recordKey);

              Alert.alert(
                'Success',
                'Patient record deleted successfully.',
              );

              navigation.goBack();

            } catch (error) {
              console.log('DELETE PATIENT ERROR:', error);

              Alert.alert(
                'Error',
                'Could not delete patient record.',
              );

            } finally {
              setIsDeleting(false);
            }
          },
        },
      ],
    );
  };

  const showValue = (value: any, fallback = 'Not provided') => {
    if (
      value === null ||
      value === undefined ||
      String(value).trim() === ''
    ) {
      return fallback;
    }

    return String(value);
  };

  if (!patient) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>
          Patient information not found.
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Text style={styles.buttonText}>
            Back to Records
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>
        Patient Details
      </Text>

      <View style={styles.card}>
        <Text style={styles.heading}>
          Patient Information
        </Text>

        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>
          {showValue(patient.name)}
        </Text>

        <Text style={styles.label}>Age</Text>
        <Text style={styles.value}>
          {showValue(patient.age)}
        </Text>

        <Text style={styles.label}>Chief Complaint</Text>
        <Text style={styles.value}>
          {showValue(patient.complaint)}
        </Text>

        <Text style={styles.label}>Diagnosis</Text>
        <Text style={styles.value}>
          {showValue(patient.diagnosis)}
        </Text>

        <Text style={styles.label}>Prescription</Text>
        <Text style={styles.value}>
          {showValue(patient.prescription)}
        </Text>

        <Text style={styles.label}>Notes</Text>
        <Text style={styles.value}>
          {showValue(patient.notes, 'No notes')}
        </Text>

        <Text style={styles.label}>Date</Text>
        <Text style={styles.value}>
          {patient.timestamp
            ? new Date(patient.timestamp).toLocaleString()
            : 'Not available'}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
        disabled={isDeleting}>
        <Text style={styles.buttonText}>
          Back to Records
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={deletePatient}
        disabled={isDeleting}>

        {isDeleting ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.buttonText}>
            Delete Patient
          </Text>
        )}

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
    lineHeight: 24,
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
    minHeight: 50,
    justifyContent: 'center',
  },

  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#F4F7FA',
  },

  errorText: {
    fontSize: 18,
    color: '#E53935',
    textAlign: 'center',
  },
});

export default PatientDetails;
