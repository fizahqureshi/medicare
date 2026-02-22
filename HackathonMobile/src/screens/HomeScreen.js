import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Animated,
  Dimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback } from '../config/httpClient';

const { width } = Dimensions.get('window');

function HomeScreen({ navigation }) {
  const [dashboard, setDashboard] = useState(null);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [criticalAlerts, setCriticalAlerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadDashboard = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/user/dashboard', { useAuth: true });
      setDashboard(response?.data || null);
    } catch (apiError) {
      const status = apiError?.response?.status;
      if (status === 401) {
        navigation.replace('Login');
        return;
      }
      console.log('Unable to load dashboard');
    }
  }, [navigation]);

  const loadUpcomingAppointments = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/appointments/upcoming', { useAuth: true });
      setUpcomingAppointments(response?.data || []);
    } catch (apiError) {
      console.log('Could not load upcoming appointments');
    }
  }, []);

  const loadCriticalAlerts = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/health-alerts/critical', {
        useAuth: true,
      });
      setCriticalAlerts(response?.data || []);
    } catch (apiError) {
      console.log('Could not load critical alerts');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
      loadUpcomingAppointments();
      loadCriticalAlerts();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    }, [fadeAnim, loadDashboard, loadUpcomingAppointments, loadCriticalAlerts])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    await loadUpcomingAppointments();
    await loadCriticalAlerts();
    setRefreshing(false);
  };

  const userName = dashboard?.user?.name || 'Patient';
  const currentDate = new Date().toLocaleDateString('en-US', { 
    weekday: 'short', 
    day: '2-digit', 
    month: '2-digit', 
    year: 'numeric' 
  }).replace(/\//g, '-');
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <View style={styles.container}>
      {/* Beautiful Gradient Header */}
      <LinearGradient 
        colors={['#1B86D4', '#0D5BA8']} 
        start={{ x: 0, y: 0 }} 
        end={{ x: 1, y: 1 }} 
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerDateTime}>{currentDate} • {currentTime}</Text>
              <Text style={styles.greeting}>Welcome, {userName}!</Text>
            </View>
            <TouchableOpacity 
              onPress={() => navigation.navigate('Profile')} 
              style={styles.profileBtn}
            >
              <LinearGradient colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']} style={styles.profileBtnInner}>
                <Ionicons name="person" size={22} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Featured Action Cards */}
          <View style={styles.actionCardsRow}>
            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => navigation.navigate('BookAppointment')}
              activeOpacity={0.8}
            >
              <LinearGradient colors={['#FFFFFF', '#F5F5F5']} style={styles.actionCardInner}>
                <View style={styles.actionIcon}>
                  <Ionicons name="add-circle" size={28} color="#1B86D4" />
                </View>
                <Text style={styles.actionCardTitle}>Book Slot</Text>
                <Text style={styles.actionCardSubtitle}>New appointment</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => navigation.navigate('AppointmentHistory')}
              activeOpacity={0.8}
            >
              <LinearGradient colors={['#FFFFFF', '#F5F5F5']} style={styles.actionCardInner}>
                <View style={styles.actionIcon}>
                  <Ionicons name="list" size={28} color="#10B981" />
                </View>
                <Text style={styles.actionCardTitle}>History</Text>
                <Text style={styles.actionCardSubtitle}>Past visits</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => navigation.navigate('MedicalRecords')}
              activeOpacity={0.8}
            >
              <LinearGradient colors={['#FFFFFF', '#F5F5F5']} style={styles.actionCardInner}>
                <View style={styles.actionIcon}>
                  <Ionicons name="document-text" size={28} color="#F59E0B" />
                </View>
                <Text style={styles.actionCardTitle}>Records</Text>
                <Text style={styles.actionCardSubtitle}>Your health</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}> 
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={'#1B86D4'} />}
          showsVerticalScrollIndicator={false}
        >
          {/* Critical Health Alerts */}
          {criticalAlerts.length > 0 && (
            <View style={styles.alertsSection}>
              {criticalAlerts.map((alert, index) => (
                <View key={index} style={styles.alertCard}>
                  <LinearGradient
                    colors={['#FF6B6B', '#FF5252']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.alertGradient}
                  >
                    <View style={styles.alertHeader}>
                      <View style={styles.alertIconBg}>
                        <Ionicons name="alert-circle" size={28} color="#FFFFFF" />
                      </View>
                      <View style={styles.alertInfo}>
                        <Text style={styles.alertTitle}>{alert.alertType.replace(/_/g, ' ')}</Text>
                        <Text style={styles.alertSeverity}>
                          {alert.severity === 'Critical' ? '⚠️ CRITICAL' : alert.severity}
                        </Text>
                      </View>
                      <View style={styles.alertDate}>
                        <Text style={styles.alertDateText}>
                          {new Date(alert.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.alertDivider} />
                    <Text style={styles.alertDescription}>{alert.description}</Text>
                    {alert.measurementValue && (
                      <View style={styles.measurementRow}>
                        <Text style={styles.measurementLabel}>Value: </Text>
                        <Text style={styles.measurementValue}>{alert.measurementValue}</Text>
                        {alert.normalRange && (
                          <Text style={styles.normalRange}> (Normal: {alert.normalRange})</Text>
                        )}
                      </View>
                    )}
                    <TouchableOpacity style={styles.dismissButton}>
                      <Text style={styles.dismissButtonText}>Dismiss Alert</Text>
                    </TouchableOpacity>
                  </LinearGradient>
                </View>
              ))}
              <TouchableOpacity
                style={styles.manageAlertsLink}
                onPress={() => navigation.navigate('HealthAlerts')}
              >
                <Ionicons name="settings" size={18} color="#1B86D4" />
                <Text style={styles.manageAlertsLinkText}>Manage Alerts & Contacts</Text>
                <Ionicons name="chevron-forward" size={18} color="#1B86D4" />
              </TouchableOpacity>
            </View>
          )}

          {/* Next Appointment - Featured Card */}
          {upcomingAppointments.length > 0 ? (
            <View style={styles.featuredSection}>
              <View style={styles.nextAppointmentCard}>
                <LinearGradient 
                  colors={['#1B86D4', '#0D5BA8']} 
                  start={{ x: 0, y: 0 }} 
                  end={{ x: 1, y: 1 }}
                  style={styles.appointmentCardGradient}
                >
                  <View style={styles.appointmentTopRow}>
                    <Text style={styles.appointmentLabel}>Next Appointment</Text>
                    <View style={styles.confirmedBadge}>
                      <Text style={styles.badgeText}>Confirmed</Text>
                    </View>
                  </View>
                  
                  <View style={styles.appointmentMain}>
                    <View>
                      <Text style={styles.doctorNameBig}>{upcomingAppointments[0].doctorName}</Text>
                      <Text style={styles.appointmentDate}>{new Date(upcomingAppointments[0].date).toDateString()}</Text>
                    </View>
                    <View style={styles.appointmentTimeBadge}>
                      <Ionicons name="time" size={20} color="#1B86D4" />
                      <Text style={styles.appointmentTime}>{upcomingAppointments[0].time}</Text>
                    </View>
                  </View>
                </LinearGradient>
              </View>
            </View>
          ) : null}

          {/* Health Metrics - Colorful Cards */}
          <View style={styles.metricsSection}>
            <Text style={styles.sectionTitle}>Health Metrics</Text>
            <View style={styles.metricsGrid}>
              <View style={styles.metricCardRed}>
                <View style={styles.metricTop}>
                  <View style={styles.metricIconBgRed}>
                    <Ionicons name="heart" size={24} color="#EF4444" />
                  </View>
                  <Text style={styles.metricValue}>72</Text>
                </View>
                <Text style={styles.metricLabel}>Heart Rate</Text>
                <Text style={styles.metricUnit}>bpm</Text>
              </View>

              <View style={styles.metricCardBlue}>
                <View style={styles.metricTop}>
                  <View style={styles.metricIconBgBlue}>
                    <Ionicons name="water" size={24} color="#3B82F6" />
                  </View>
                  <Text style={styles.metricValue}>120/80</Text>
                </View>
                <Text style={styles.metricLabel}>Blood Pressure</Text>
                <Text style={styles.metricUnit}>mmHg</Text>
              </View>

              <View style={styles.metricCardGreen}>
                <View style={styles.metricTop}>
                  <View style={styles.metricIconBgGreen}>
                    <Ionicons name="footsteps" size={24} color="#10B981" />
                  </View>
                  <Text style={styles.metricValue}>8,450</Text>
                </View>
                <Text style={styles.metricLabel}>Steps</Text>
                <Text style={styles.metricUnit}>today</Text>
              </View>

              <View style={styles.metricCardPurple}>
                <View style={styles.metricTop}>
                  <View style={styles.metricIconBgPurple}>
                    <Ionicons name="moon" size={24} color="#8B5CF6" />
                  </View>
                  <Text style={styles.metricValue}>7h 30m</Text>
                </View>
                <Text style={styles.metricLabel}>Sleep</Text>
                <Text style={styles.metricUnit}>last night</Text>
              </View>
            </View>
          </View>

          {/* All Appointments List */}
          {upcomingAppointments.length > 1 ? (
            <View style={styles.allAppointmentsSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>All Appointments</Text>
                <TouchableOpacity onPress={() => navigation.navigate('UpcomingAppointments')}>
                  <Text style={styles.seeAllLink}>View All →</Text>
                </TouchableOpacity>
              </View>

              {upcomingAppointments.slice(1, 3).map((appointment, index) => (
                <View key={index} style={styles.appointmentListCard}>
                  <View style={styles.appointmentListIconBg}>
                    <Ionicons name="medical" size={20} color="#1B86D4" />
                  </View>
                  <View style={styles.appointmentListInfo}>
                    <Text style={styles.appointmentListName}>{appointment.doctorName}</Text>
                    <View style={styles.appointmentListMeta}>
                      <Ionicons name="calendar-outline" size={12} color="#6B7F95" />
                      <Text style={styles.appointmentListMetaText}>
                        {new Date(appointment.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </Text>
                      <Text style={styles.appointmentListMetaDot}> • </Text>
                      <Ionicons name="time-outline" size={12} color="#6B7F95" />
                      <Text style={styles.appointmentListMetaText}>{appointment.time}</Text>
                    </View>
                  </View>
                  <View style={styles.statusIndicatorBooked}>
                    <Text style={styles.statusIndicatorText}>Booked</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {/* Health Tracking Features - NEW WIDGETS */}
          <View style={styles.trackingSection}>
            <Text style={styles.sectionTitle}>Health Tracking</Text>
            
            {/* AI Consult Widget */}
            <TouchableOpacity
              style={styles.trackingWidget}
              onPress={() => navigation.navigate('AIConsult')}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#E0E7FF', '#C7D2FE']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.trackingWidgetGradient}
              >
                <View style={styles.trackingWidgetContent}>
                  <Ionicons name="chatbubbles" size={24} color="#4338CA" />
                  <View style={styles.trackingWidgetText}>
                    <Text style={styles.trackingWidgetTitle}>AI Consult</Text>
                    <Text style={styles.trackingWidgetSubtitle}>Ask about Medicare</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#4338CA" />
              </LinearGradient>
            </TouchableOpacity>

            {/* Medicine Schedule Widget */}
            <TouchableOpacity 
              style={styles.trackingWidget}
              onPress={() => navigation.navigate('MedicineSchedule')}
              activeOpacity={0.8}
            >
              <LinearGradient 
                colors={['#FEE2E2', '#FECACA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.trackingWidgetGradient}
              >
                <View style={styles.trackingWidgetContent}>
                  <Ionicons name="flask-sharp" size={24} color="#DC2626" />
                  <View style={styles.trackingWidgetText}>
                    <Text style={styles.trackingWidgetTitle}>Medicine Schedule</Text>
                    <Text style={styles.trackingWidgetSubtitle}>Track daily medicines</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#DC2626" />
              </LinearGradient>
            </TouchableOpacity>

            {/* Body Metrics Widget */}
            <TouchableOpacity 
              style={styles.trackingWidget}
              onPress={() => navigation.navigate('BodyMetrics')}
              activeOpacity={0.8}
            >
              <LinearGradient 
                colors={['#DBEAFE', '#BFDBFE']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.trackingWidgetGradient}
              >
                <View style={styles.trackingWidgetContent}>
                  <Ionicons name="barbell" size={24} color="#1E40AF" />
                  <View style={styles.trackingWidgetText}>
                    <Text style={styles.trackingWidgetTitle}>Body Metrics</Text>
                    <Text style={styles.trackingWidgetSubtitle}>Weight & measurements</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#1E40AF" />
              </LinearGradient>
            </TouchableOpacity>

            {/* Daily Checklist Widget */}
            <TouchableOpacity 
              style={styles.trackingWidget}
              onPress={() => navigation.navigate('DailyChecklist')}
              activeOpacity={0.8}
            >
              <LinearGradient 
                colors={['#DCFCE7', '#BBFAE7']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.trackingWidgetGradient}
              >
                <View style={styles.trackingWidgetContent}>
                  <Ionicons name="checkmark-done-circle" size={24} color="#047857" />
                  <View style={styles.trackingWidgetText}>
                    <Text style={styles.trackingWidgetTitle}>Daily Checklist</Text>
                    <Text style={styles.trackingWidgetSubtitle}>Health goals & habits</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#047857" />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Wellness Tips Section */}
          <View style={styles.wellnessSection}>
            <Text style={styles.sectionTitle}>Wellness Tips</Text>
            
            <View style={styles.tipCard}>
              <View style={styles.tipIcon}>
                <Ionicons name="water" size={24} color="#3B82F6" />
              </View>
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Stay Hydrated</Text>
                <Text style={styles.tipDescription}>Drink 8 glasses of water daily for optimal health and energy</Text>
              </View>
            </View>

            <View style={styles.tipCard}>
              <View style={styles.tipIcon}>
                <Ionicons name="fitness" size={24} color="#10B981" />
              </View>
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Exercise Daily</Text>
                <Text style={styles.tipDescription}>30 minutes of physical activity boosts immunity and mood</Text>
              </View>
            </View>

            <View style={styles.tipCard}>
              <View style={styles.tipIcon}>
                <Ionicons name="moon" size={24} color="#8B5CF6" />
              </View>
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Sleep Well</Text>
                <Text style={styles.tipDescription}>Get 7-9 hours of quality sleep for body recovery</Text>
              </View>
            </View>

            <View style={styles.tipCard}>
              <View style={styles.tipIcon}>
                <Ionicons name="leaf" size={24} color="#EC4899" />
              </View>
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Eat Healthy</Text>
                <Text style={styles.tipDescription}>Include fruits, vegetables, and whole grains in meals</Text>
              </View>
            </View>

            <View style={styles.tipCard}>
              <View style={styles.tipIcon}>
                <Ionicons name="happy" size={24} color="#F59E0B" />
              </View>
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Manage Stress</Text>
                <Text style={styles.tipDescription}>Practice relaxation techniques and mindfulness daily</Text>
              </View>
            </View>

            <View style={styles.tipCard}>
              <View style={styles.tipIcon}>
                <Ionicons name="hospital" size={24} color="#EF4444" />
              </View>
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Regular Checkups</Text>
                <Text style={styles.tipDescription}>Schedule annual health checkups with your doctor</Text>
              </View>
            </View>

            <View style={styles.tipCard}>
              <View style={styles.tipIcon}>
                <Ionicons name="leaf" size={24} color="#06B6D4" />
              </View>
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Meditate</Text>
                <Text style={styles.tipDescription}>10 minutes of meditation reduces anxiety and improves focus</Text>
              </View>
            </View>

            <View style={styles.tipCard}>
              <View style={styles.tipIcon}>
                <Ionicons name="shield-checkmark" size={24} color="#14B8A6" />
              </View>
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Hygiene Matters</Text>
                <Text style={styles.tipDescription}>Wash hands regularly to prevent infections and diseases</Text>
              </View>
            </View>
          </View>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </Animated.View>

      {/* Enhanced Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>
          <Ionicons name="home" size={24} color="#1B86D4" />
          <Text style={styles.navLabel}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('UpcomingAppointments')}>
          <Ionicons name="calendar-outline" size={24} color="#6B7F95" />
          <Text style={styles.navLabel}>Appointments</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('MedicalRecords')}>
          <Ionicons name="document-text-outline" size={24} color="#6B7F95" />
          <Text style={styles.navLabel}>Records</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Profile')}>
          <Ionicons name="person-circle-outline" size={24} color="#6B7F95" />
          <Text style={styles.navLabel}>Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  headerContent: {
    gap: 18,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerDateTime: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  profileBtn: {
    padding: 0,
  },
  profileBtnInner: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Action Cards Row
  actionCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionCard: {
    flex: 1,
    height: 110,
    borderRadius: 16,
    overflow: 'hidden',
  },
  actionCardInner: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionIcon: {
    marginBottom: 6,
  },
  actionCardTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1B2B3F',
    textAlign: 'center',
  },
  actionCardSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7F95',
    textAlign: 'center',
  },

  // Alerts Section
  alertsSection: {
    marginBottom: 24,
  },
  alertCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  alertGradient: {
    padding: 18,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  alertIconBg: {
    marginRight: 12,
  },
  alertInfo: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  alertSeverity: {
    fontSize: 12,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  alertDate: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  alertDateText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  alertDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginVertical: 12,
  },
  alertDescription: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
    lineHeight: 20,
  },
  measurementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  measurementLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  measurementValue: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  normalRange: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.75)',
    marginLeft: 4,
  },
  dismissButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  dismissButtonText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  manageAlertsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF1FF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  manageAlertsLinkText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1B86D4',
    letterSpacing: 0.3,
  },

  // Content
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 120,
  },

  // Featured Section
  featuredSection: {
    marginBottom: 24,
  },
  nextAppointmentCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#1B86D4',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  appointmentCardGradient: {
    padding: 20,
  },
  appointmentTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  appointmentLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: 0.2,
  },
  confirmedBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  appointmentMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  doctorNameBig: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  appointmentDate: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  appointmentTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
  },
  appointmentTime: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B86D4',
  },

  // Metrics Section
  metricsSection: {
    marginBottom: 26,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 16,
    letterSpacing: 0.4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  seeAllLink: {
    fontSize: 13,
    fontWeight: '900',
    color: '#1B86D4',
    letterSpacing: 0.3,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  metricCard: {
    width: (width - 48) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  metricTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  metricIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1B2B3F',
    marginBottom: 2,
  },
  metricUnit: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7F95',
  },

  // Metric Cards by Color
  metricCardRed: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderLeftColor: '#EF4444',
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  metricCardBlue: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderLeftColor: '#3B82F6',
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  metricCardGreen: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderLeftColor: '#10B981',
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  metricCardPurple: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderLeftColor: '#8B5CF6',
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  metricIconBgRed: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricIconBgBlue: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricIconBgGreen: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricIconBgPurple: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },

  // All Appointments Section
  allAppointmentsSection: {
    marginBottom: 26,
  },
  appointmentListCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  appointmentListIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  appointmentListIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(27, 134, 212, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  appointmentListInfo: {
    flex: 1,
  },
  appointmentListName: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 4,
  },
  appointmentListMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appointmentListMetaText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7F95',
  },
  appointmentListMetaDot: {
    color: '#6B7F95',
    marginHorizontal: 2,
  },
  statusIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusIndicatorBooked: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#E8F5E9',
  },
  statusIndicatorText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#10B981',
  },

  // Health Tracking Section - NEW
  trackingSection: {
    marginBottom: 26,
  },
  trackingWidget: {
    marginBottom: 12,
    borderRadius: 14,
    overflow: 'hidden',
  },
  trackingWidgetGradient: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  trackingWidgetContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  trackingWidgetText: {
    marginLeft: 14,
    flex: 1,
  },
  trackingWidgetTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 2,
  },
  trackingWidgetSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },

  // Wellness Section
  wellnessSection: {
    marginBottom: 20,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBF0',
    borderRadius: 14,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  tipIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 2,
  },
  tipDescription: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7F95',
    lineHeight: 16,
  },

  // Bottom Navigation
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E8EEF5',
  },
  navItem: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    height: 72,
  },
  navLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B7F95',
    marginTop: 4,
  },

  // Spacers
  bottomSpacer: {
    height: 40,
  },
});

export default HomeScreen;
