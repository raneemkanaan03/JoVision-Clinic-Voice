
import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

function PatientForm({navigation}: any) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [complaint, setComplaint] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState('');
  const [notes, setNotes] = useState('');

  const savePatient = async () => {
    if (!name.trim() || !complaint.trim()) {
      Alert.alert('Error', 'Patient name and complaint are required');
      return;
    }

    if (
      age.trim() !== '' &&
      (!/^\d+$/.test(age) || Number(age) < 0 || Number(age) > 130)
    ) {
      Alert.alert('Error', 'Age must be between 0 and 130');
      return;
    }

    const timestamp = Date.now();

    const patient = {
      id: timestamp.toString(),
      name: name.trim(),
      age,
      complaint: complaint.trim(),
      diagnosis,
      prescription,
      notes,
      timestamp,
    };

    try {
      await AsyncStorage.setItem(
        `record_${timestamp}`,
        JSON.stringify(patient),
      );

      Alert.alert('Success', 'Patient saved successfully');

      setName('');
      setAge('');
      setComplaint('');
      setDiagnosis('');
      setPrescription('');
      setNotes('');

      navigation.navigate('Records');
    } catch (error) {
      Alert.alert('Error', 'Could not save patient');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Clinic Voice Form</Text>

      <Text style={styles.label}>Patient Name *</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter patient name"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Age</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter age"
        keyboardType="numeric"
        value={age}
        onChangeText={setAge}
      />

      <Text style={styles.label}>Chief Complaint *</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter chief complaint"
        value={complaint}
        onChangeText={setComplaint}
      />

      <Text style={styles.label}>Diagnosis</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter diagnosis"
        value={diagnosis}
        onChangeText={setDiagnosis}
      />

      <Text style={styles.label}>Prescription</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter prescription"
        value={prescription}
        onChangeText={setPrescription}
      />

      <Text style={styles.label}>Notes</Text>
      <TextInput
        style={[styles.input, styles.notes]}
        placeholder="Enter notes"
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      <Button title="Submit" onPress={savePatient} />
      <View style={styles.space} />
      <Button
        title="View Records"
        onPress={() => navigation.navigate('Records')}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#F4F7FA',
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#174568',
    textAlign: 'center',
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 7,
    color: '#174568',
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 15,
  },
  notes: {
    height: 100,
    textAlignVertical: 'top',
  },
  space: {
    height: 12,
  },
});

export default PatientForm;
