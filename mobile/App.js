import React, { useState } from 'react';
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookingScreen } from './src/modules/reservations/screens/BookingScreen';
import { ReservationsScreen } from './src/modules/reservations/screens/ReservationsScreen';
import { ReservationDetailScreen } from './src/modules/reservations/screens/ReservationDetailScreen';
import { demoEvent } from './src/mocks/bookingMock';

export default function App() {
  const [screen, setScreen] = useState('booking');
  const [reservation, setReservation] = useState(null);
  const goDetail = (item) => { setReservation(item); setScreen('detail'); };
  return <SafeAreaView style={styles.safe}>
    <StatusBar barStyle="dark-content" />
    <View style={styles.header}><Text style={styles.brand}>EventConnect</Text><Text style={styles.caption}>Vos événements, simplement</Text></View>
    <View style={styles.tabs}>
      <Tab label="Réserver" active={screen === 'booking'} onPress={() => setScreen('booking')} />
      <Tab label="Mes réservations" active={screen === 'list'} onPress={() => setScreen('list')} />
    </View>
    <ScrollView contentContainerStyle={styles.content}>
      {screen === 'booking' && <BookingScreen event={demoEvent} onCreated={goDetail} />}
      {screen === 'list' && <ReservationsScreen onSelect={goDetail} />}
      {screen === 'detail' && reservation && <ReservationDetailScreen reservation={reservation} onBack={() => setScreen('list')} />}
    </ScrollView>
  </SafeAreaView>;
}
function Tab({ label, active, onPress }) { return <TouchableOpacity onPress={onPress} style={[styles.tab, active && styles.activeTab]}><Text style={[styles.tabText, active && styles.activeText]}>{label}</Text></TouchableOpacity>; }
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#f6f7fb' }, header: { paddingHorizontal: 22, paddingTop: 18, paddingBottom: 12 }, brand: { color: '#18234a', fontWeight: '800', fontSize: 25 }, caption: { color: '#77809a', marginTop: 3 }, tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingVertical: 10 }, tab: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#e9ebf3' }, activeTab: { backgroundColor: '#263b82' }, tabText: { color: '#626b84', fontWeight: '600' }, activeText: { color: '#fff' }, content: { padding: 18, paddingBottom: 40 } });
