import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { reservationsApi } from '../services/reservationsApi';

export function OrganizerReservationsScreen({ eventId, token }) {
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { setItems(await reservationsApi.forOrganizerEvent(eventId, token)); } catch (e) { setError(e.message); } finally { setLoading(false); } }, [eventId, token]);
  useEffect(() => { load(); }, [load]);
  if (loading) return <ActivityIndicator color="#2d438d" />;
  if (error) return <TouchableOpacity onPress={load}><Text style={{ color: '#a43d48' }}>{error} · Réessayer</Text></TouchableOpacity>;
  if (!items.length) return <Text style={{ color: '#68728a' }}>Aucune réservation pour cet événement.</Text>;
  return <View>{items.map((item) => <View key={item.id} style={{ backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 10 }}><Text style={{ color: '#18234a', fontWeight: '800' }}>Réservation {item.id}</Text><Text style={{ color: '#68728a', marginTop: 5 }}>{item.quantity} place(s) · {item.totalAmount} MAD</Text><Text style={{ color: '#5367b1', marginTop: 5 }}>{item.status}</Text></View>)}</View>;
}
