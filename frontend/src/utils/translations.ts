export type Language = 'en' | 'hi';

export const translations: Record<string, Record<Language, string>> = {
  // App & Brand
  app_name: {
    en: 'NAVRA',
    hi: 'नावरा',
  },
  full_name: {
    en: 'NAVRA — Navigation, Analysis, Visibility, Routing & Automation',
    hi: 'नावरा — नेविगेशन, एनालिसिस, विजिबिलिटी, रूटिंग एंड ऑटोमेशन',
  },
  tagline: {
    en: 'Intelligent Navigation & Control System',
    hi: 'इंटेलिजेंट नेविगेशन एंड कंट्रोल सिस्टम',
  },
  indian_railways: {
    en: 'Indian Railways',
    hi: 'भारतीय रेल',
  },
  ministry_of_railways: {
    en: 'Ministry of Railways',
    hi: 'रेल मंत्रालय',
  },
  live_telemetry: {
    en: 'Live Telemetry Feed',
    hi: 'लाइव टेलीमेट्री फीड',
  },

  // Navigation Items
  nav_train_search: {
    en: 'Train Search',
    hi: 'ट्रेन खोजें',
  },
  nav_pnr_enquiry: {
    en: 'PNR Enquiry',
    hi: 'पीएनआर स्थिति',
  },
  nav_platform_display: {
    en: 'Platform Display',
    hi: 'प्लेटफ़ॉर्म डिस्प्ले',
  },
  nav_station_timetable: {
    en: 'Station Timetable',
    hi: 'स्टेशन समय-सारिणी',
  },
  nav_fleet_overview: {
    en: 'Fleet Overview',
    hi: 'फ्लीट अवलोकन',
  },
  nav_zone_control: {
    en: 'Zone Control',
    hi: 'ज़ोन नियंत्रण',
  },
  nav_division_monitor: {
    en: 'Division Monitor',
    hi: 'मंडल मॉनिटर',
  },
  nav_division_control: {
    en: 'Division Control',
    hi: 'मंडल नियंत्रण',
  },
  nav_corridor_monitor: {
    en: 'Corridor Monitor',
    hi: 'कॉरिडोर मॉनिटर',
  },
  nav_incidents: {
    en: 'Incidents & Alerts',
    hi: 'घटनाएं एवं अलर्ट',
  },
  nav_ml_metrics: {
    en: 'ML Metrics',
    hi: 'एमएल मेट्रिक्स',
  },

  // Controls & Actions
  switch_persona: {
    en: 'Switch Operating Persona',
    hi: 'ऑपरेटिंग पद बदलें',
  },
  sign_in: {
    en: 'Sign In',
    hi: 'साइन इन',
  },
  sign_out: {
    en: 'Sign Out',
    hi: 'साइन आउट',
  },
  saved_trains: {
    en: 'Saved Trains',
    hi: 'सहेजी गई ट्रेनें',
  },
  quick_switch: {
    en: 'Quick Switch:',
    hi: 'त्वरित चयन:',
  },
  popular_stations: {
    en: 'Popular Stations:',
    hi: 'प्रमुख स्टेशन:',
  },

  // Station Display (PIDS)
  pids_title: {
    en: 'LIVE PASSENGER ARRIVALS & PLATFORM ASSIGNMENTS',
    hi: 'लाइव यात्री आगमन एवं प्लेटफ़ॉर्म आवंटन',
  },
  pids_subtitle: {
    en: 'POWERED BY NAVRA — INTELLIGENT NAVIGATION & CONTROL SYSTEM',
    hi: 'नावरा — इंटेलिजेंट नेविगेशन एंड कंट्रोल सिस्टम द्वारा संचालित',
  },
  select_or_search_station: {
    en: 'Select or Search Station:',
    hi: 'स्टेशन चुनें या खोजें:',
  },
  search_station_placeholder: {
    en: 'Search station name or code...',
    hi: 'स्टेशन का नाम या कोड खोजें...',
  },
  all_terminals: {
    en: 'ALL TERMINALS (Network-Wide)',
    hi: 'सभी टर्मिनल (संपूर्ण भारतीय रेल)',
  },
  platform_sync: {
    en: 'Platform Sync',
    hi: 'प्लेटफ़ॉर्म सिंक',
  },
  live_arrivals_departures: {
    en: 'Live Platform Arrivals & Departures',
    hi: 'लाइव प्लेटफ़ॉर्म आगमन एवं प्रस्थान',
  },
  filter_train_placeholder: {
    en: 'Filter train no. or name...',
    hi: 'ट्रेन नंबर या नाम से फ़िल्टर करें...',
  },
  active_services: {
    en: 'active coaching services',
    hi: 'सक्रिय ट्रेन सेवाएं',
  },
  col_train_no: {
    en: 'Train No.',
    hi: 'गाड़ी संख्या',
  },
  col_train_name: {
    en: 'Train Name',
    hi: 'ट्रेन का नाम',
  },
  col_route: {
    en: 'Route',
    hi: 'मार्ग',
  },
  train: {
    en: 'Train',
    hi: 'ट्रेन',
  },
  col_platform: {
    en: 'Platform',
    hi: 'प्लेटफ़ॉर्म',
  },
  col_assigned_platform: {
    en: 'Assigned Platform',
    hi: 'आवंटित प्लेटफ़ॉर्म',
  },
  col_scheduled: {
    en: 'Scheduled',
    hi: 'निर्धारित समय',
  },
  col_delay: {
    en: 'Delay',
    hi: 'विलंब',
  },
  col_dynamic_eta: {
    en: 'Dynamic ETA',
    hi: 'अनुमानित समय (ETA)',
  },
  col_status: {
    en: 'Status',
    hi: 'स्थिति',
  },
  col_announcement: {
    en: 'Announcement',
    hi: 'उद्घोषणा',
  },
  right_time: {
    en: 'RIGHT TIME',
    hi: 'सही समय',
  },
  on_time: {
    en: 'ON TIME',
    hi: 'समय पर',
  },
  delayed: {
    en: 'DELAYED',
    hi: 'विलंबित',
  },
  running_late: {
    en: 'RUNNING LATE',
    hi: 'देरी से',
  },
  severely_delayed: {
    en: 'SEVERELY DELAYED',
    hi: 'अत्यधिक विलंबित',
  },
  audio_announcement: {
    en: 'Audio Announcement',
    hi: 'ऑडियो उद्घोषणा',
  },
  broadcasting: {
    en: 'Broadcasting...',
    hi: 'प्रसारित हो रहा है...',
  },
  no_trains_scheduled: {
    en: 'No trains currently scheduled for this terminal',
    hi: 'इस टर्मिनल के लिए वर्तमान में कोई ट्रेन निर्धारित नहीं है',
  },

  // Train Search
  train_search_title: {
    en: 'Train Search',
    hi: 'ट्रेन खोजें',
  },
  train_search_subtitle: {
    en: 'Find passenger trains by Train Number or Train Name, or find trains operating between stations.',
    hi: 'ट्रेन नंबर या नाम से ट्रेन खोजें, अथवा दो स्टेशनों के बीच चलने वाली ट्रेनों की जानकारी प्राप्त करें।',
  },
  tab_search_number: {
    en: 'Search by Train No. / Name',
    hi: 'ट्रेन नंबर / नाम से खोजें',
  },
  tab_search_route: {
    en: 'Search Trains Between Stations',
    hi: 'दो स्टेशनों के बीच ट्रेनें खोजें',
  },
  input_train_number_placeholder: {
    en: 'Enter Train Number (e.g. 12259) or Train Name (e.g. Duronto)...',
    hi: 'ट्रेन नंबर (उदा. 12259) या ट्रेन का नाम (उदा. दूरंतो) दर्ज करें...',
  },
  btn_search_train: {
    en: 'Search Train',
    hi: 'ट्रेन खोजें',
  },
  recent_searches: {
    en: 'Recent Searches',
    hi: 'हालिया खोजें',
  },
  clear_history: {
    en: 'Clear History',
    hi: 'इतिहास साफ़ करें',
  },
  from_station_label: {
    en: 'From (Source Station)',
    hi: 'कहाँ से (प्रस्थान स्टेशन)',
  },
  from_station_placeholder: {
    en: 'e.g. New Delhi (NDLS) or NDLS...',
    hi: 'उदा. नई दिल्ली (NDLS) या NDLS...',
  },
  to_station_label: {
    en: 'To (Destination Station)',
    hi: 'कहाँ तक (गंतव्य स्टेशन)',
  },
  to_station_placeholder: {
    en: 'e.g. Kanpur Central (CNB) or CNB...',
    hi: 'उदा. कानपुर सेंट्रल (CNB) या CNB...',
  },
  btn_find_trains: {
    en: 'Find Trains',
    hi: 'ट्रेनें ढूंढें',
  },
  finding_trains: {
    en: 'Finding Trains...',
    hi: 'ट्रेनें खोजी जा रही हैं...',
  },
  btn_reset: {
    en: 'Reset',
    hi: 'रीसेट',
  },
  search_results: {
    en: 'Search Results',
    hi: 'खोज परिणाम',
  },
  btn_live_tracking: {
    en: 'Live Tracking',
    hi: 'लाइव ट्रैकिंग',
  },
  dep_time: {
    en: 'Dep',
    hi: 'प्रस्थान',
  },
  arr_time: {
    en: 'Arr',
    hi: 'आगमन',
  },
  btn_check_pnr: {
    en: 'Check PNR Status',
    hi: 'पीएनआर स्थिति देखें',
  },
  searching_network: {
    en: 'Searching Indian Railways network...',
    hi: 'भारतीय रेल नेटवर्क में खोज जारी है...',
  },
  no_trains_found: {
    en: 'No trains found',
    hi: 'कोई ट्रेन नहीं मिली',
  },
  trains_found: {
    en: 'trains found',
    hi: 'ट्रेनें मिलीं',
  },
  train_found: {
    en: 'train found',
    hi: 'ट्रेन मिली',
  },
  on_time_badge: {
    en: 'On Time',
    hi: 'समय पर',
  },
  delayed_badge: {
    en: 'Delayed',
    hi: 'विलंबित',
  },
  late_badge: {
    en: 'Late',
    hi: 'देरी से',
  },
  search_prompt_title: {
    en: 'Search for any Indian Railways train',
    hi: 'किसी भी भारतीय रेल ट्रेन को खोजें',
  },
  search_prompt_desc: {
    en: 'Enter a train number or name or select source and destination stations above to see running details and schedules.',
    hi: 'ट्रेन नंबर या नाम दर्ज करें, अथवा ऊपर प्रस्थान और गंतव्य स्टेशन चुनकर लाइव स्थिति देखें।',
  },

  // PNR Enquiry
  pnr_title: {
    en: 'Passenger PNR Enquiry',
    hi: 'यात्री पीएनआर पूछताछ',
  },
  pnr_subtitle: {
    en: 'Check current reservation status, coach/berth confirmation, and chart preparation status.',
    hi: 'वर्तमान आरक्षण स्थिति, कोच/बर्थ पुष्टिकरण और चार्ट तैयार होने की स्थिति की जांच करें।',
  },
  enter_pnr_label: {
    en: 'Enter 10-Digit Passenger Name Record (PNR)',
    hi: '10-अंकीय पैसेंजर नेम रिकॉर्ड (PNR) दर्ज करें',
  },
  btn_get_pnr_status: {
    en: 'Get PNR Status',
    hi: 'पीएनआर स्थिति देखें',
  },
  checking_prs: {
    en: 'Checking PRS...',
    hi: 'पीआरएस से जांच जारी है...',
  },
  test_vouchers: {
    en: 'Test Vouchers:',
    hi: 'परीक्षण वाउचर:',
  },
  chart_prepared: {
    en: 'CHART PREPARED',
    hi: 'चार्ट तैयार है',
  },
  chart_not_prepared: {
    en: 'CHART NOT PREPARED',
    hi: 'चार्ट अभी तैयार नहीं हुआ',
  },
  journey_date: {
    en: 'Journey Date',
    hi: 'यात्रा तिथि',
  },
  class_quota: {
    en: 'Class / Quota',
    hi: 'श्रेणी / कोटा',
  },
  boarding_station: {
    en: 'Boarding Station',
    hi: 'बोर्डिंग स्टेशन',
  },
  reservation_upto: {
    en: 'Reservation Upto',
    hi: 'आरक्षण तक',
  },
  passenger_status_heading: {
    en: 'Passenger Booking & Current Status',
    hi: 'यात्री बुकिंग एवं वर्तमान स्थिति',
  },
  col_booking_status: {
    en: 'Booking Status',
    hi: 'बुकिंग स्थिति',
  },
  col_current_status: {
    en: 'Current Status',
    hi: 'वर्तमान स्थिति',
  },
  col_coach: {
    en: 'Coach',
    hi: 'कोच',
  },
  col_berth: {
    en: 'Berth / Seat',
    hi: 'बर्थ / सीट',
  },
  col_berth_type: {
    en: 'Berth Type',
    hi: 'बर्थ का प्रकार',
  },
  passenger_label: {
    en: 'Passenger',
    hi: 'यात्री',
  },
  btn_track_train: {
    en: 'Track Train Live',
    hi: 'ट्रेन लाइव ट्रैक करें',
  },

  // Corridor Monitor
  corridor_title: {
    en: 'High Density Network (HDN) Corridor Monitor',
    hi: 'हाई डेंसिटी नेटवर्क (HDN) कॉरिडोर मॉनिटर',
  },
  corridor_subtitle: {
    en: 'Operating authority partitioned strictly by Railway Zone and Section Divisions',
    hi: 'रेलवे ज़ोन और मंडल के अनुसार अनुभागों का वास्तविक समय संचालन',
  },
  authorized_zone: {
    en: 'Authorized Zone',
    hi: 'अधिकृत ज़ोन',
  },

  // Passenger Journey & Live Telemetry
  running_status: {
    en: 'RUNNING STATUS',
    hi: 'चलने की स्थिति',
  },
  current_delay: {
    en: 'CURRENT DELAY',
    hi: 'वर्तमान विलंब',
  },
  next_stop: {
    en: 'NEXT STOP',
    hi: 'अगला स्टॉप',
  },
  destination_eta_heading: {
    en: 'DESTINATION ETA',
    hi: 'गंतव्य आगमन (ETA)',
  },
  current_location: {
    en: 'CURRENT TRAIN LOCATION',
    hi: 'ट्रेन की वर्तमान स्थिति',
  },
  forecast_heading: {
    en: 'DELAY PREDICTION & ARRIVAL FORECAST',
    hi: 'विलंब पूर्वानुमान एवं आगमन समय',
  },
  weather_route: {
    en: 'WEATHER ALONG ROUTE',
    hi: 'मार्ग का मौसम',
  },
  progress_timeline: {
    en: 'Journey Progress Timeline',
    hi: 'यात्रा प्रगति समय-रेखा',
  },
  expected_arrival_at: {
    en: 'Expected Arrival at',
    hi: 'अनुमानित आगमन',
  },
  forecast_confidence: {
    en: 'Forecast Confidence:',
    hi: 'पूर्वानुमान सटीकता:',
  },
  prediction_disclaimer: {
    en: 'Prediction may adjust dynamically based on en-route conditions.',
    hi: 'मार्ग की परिस्थितियों के आधार पर पूर्वानुमान वास्तविक समय में समायोजित हो सकता है।',
  },
  normal_weather: {
    en: 'Normal Operating Weather',
    hi: 'सामान्य परिचालन मौसम',
  },
  visibility_clear: {
    en: 'Clear route visibility reported across current track sections.',
    hi: 'वर्तमान ट्रैक अनुभागों पर सामान्य दृश्यता दर्ज की गई है।',
  },
  weather_conditions: {
    en: 'Conditions:',
    hi: 'मौसम:',
  },
  visibility: {
    en: 'Visibility:',
    hi: 'दृश्यता:',
  },
  view_on_map: {
    en: 'View Train Location on Map',
    hi: 'नक्शे पर ट्रेन की स्थिति देखें',
  },
  save_journey: {
    en: 'Save',
    hi: 'सहेजें',
  },
  saved_journey: {
    en: 'Saved',
    hi: 'सहेजा गया',
  },
  copy_telemetry: {
    en: 'Copy Telemetry',
    hi: 'टेलीमेट्री कॉपी करें',
  },
  share_whatsapp: {
    en: 'WhatsApp',
    hi: 'व्हाट्सएप',
  },
  preview_dossier: {
    en: 'Preview Telemetry Dossier',
    hi: 'टेलीमेट्री विवरण देखें',
  },
  download_dossier: {
    en: 'Download Text Dossier',
    hi: 'डेटा डाउनलोड करें',
  },
  gps_active: {
    en: 'GPS-guided position active',
    hi: 'जीपीएस लाइव ट्रैकिंग सक्रिय',
  },
  departed: {
    en: 'Departed',
    hi: 'प्रस्थान कर चुकी',
  },
  arrived: {
    en: 'Arrived',
    hi: 'पहुंच चुकी',
  },
  halted_at_station: {
    en: 'Halted at Station',
    hi: 'स्टेशन पर खड़ी है',
  },
  running_smoothly: {
    en: 'Running',
    hi: 'चल रही है',
  },
  min_delay: {
    en: 'min delay',
    hi: 'मिनट विलंब',
  },
  min: {
    en: 'min',
    hi: 'मिनट',
  },
  home: {
    en: 'Home',
    hi: 'होम',
  },
  train_no_prefix: {
    en: 'Train',
    hi: 'गाड़ी',
  },
  station_timetable: {
    en: 'Station Timetable',
    hi: 'स्टेशन समय-सारिणी',
  },
  station: {
    en: 'Station',
    hi: 'स्टेशन',
  },
  scheduled: {
    en: 'Scheduled',
    hi: 'निर्धारित',
  },
  expected: {
    en: 'Expected',
    hi: 'अनुमानित',
  },
  status: {
    en: 'Status',
    hi: 'स्थिति',
  },
  live_journey_map: {
    en: 'Live Journey Route Map',
    hi: 'लाइव यात्रा रूट मैप',
  },
  live_journey_map_desc: {
    en: "Track the train's progress across all intermediate stations on the Indian Railways mainline.",
    hi: 'भारतीय रेल मुख्य मार्ग के सभी मध्यवर्ती स्टेशनों पर ट्रेन की प्रगति ट्रैक करें।',
  },
  platform_notice: {
    en: 'Platform assignments will be announced as the train approaches each station.',
    hi: 'ट्रेन के प्रत्येक स्टेशन के समीप पहुंचने पर प्लेटफॉर्म की घोषणा की जाएगी।',
  },
  approx_km_to_next: {
    en: 'Approx. {km} km to next stop • Updated live',
    hi: 'अगले स्टॉप से लगभग {km} किमी दूर • लाइव अपडेट',
  },
  copy_dossier: {
    en: 'Copy Telemetry',
    hi: 'टेलीमेट्री कॉपी करें',
  },
  dossier_copied: {
    en: 'Dossier Copied!',
    hi: 'डेटा कॉपी हो गया!',
  },
  dossier_preview_title: {
    en: 'Live Dispatch Dossier Preview',
    hi: 'लाइव डिस्पैच विवरण',
  },
  copy_to_clipboard: {
    en: 'Copy to Clipboard',
    hi: 'क्लिपबोर्ड पर कॉपी करें',
  },
  send_via_whatsapp: {
    en: 'Send via WhatsApp',
    hi: 'व्हाट्सएप पर भेजें',
  },
  my_saved_journeys: {
    en: 'My Saved Journeys',
    hi: 'मेरी सहेजी गई यात्राएं',
  },
  pinned_count: {
    en: 'Pinned',
    hi: 'पिन की गई',
  },
  live_arrival_alerts: {
    en: 'Live arrival alerts & fast status jump',
    hi: 'लाइव आगमन अलर्ट और तुरंत स्थिति',
  },
  updating_telemetry: {
    en: 'Updating saved train telemetry...',
    hi: 'सहेजी गई ट्रेनों का डेटा अपडेट हो रहा है...',
  },
  wishlist_empty: {
    en: 'Your Wishlist is Empty',
    hi: 'आपकी विशलिस्ट खाली है',
  },
  wishlist_empty_desc: {
    en: 'Click the star icon ⭐ next to any train in the tracking search to pin it here.',
    hi: 'किसी भी ट्रेन को यहाँ पिन करने के लिए ट्रैकिंग खोज में स्टार आइकन ⭐ पर क्लिक करें।',
  },
  track_train: {
    en: 'Track Train',
    hi: 'ट्रेन ट्रैक करें',
  },
  speed_kmh: {
    en: 'Speed: {speed} km/h',
    hi: 'गति: {speed} किमी/घंटा',
  },
  passenger_alert_sync: {
    en: 'Passenger Alert Sync',
    hi: 'यात्री अलर्ट सिंक',
  },
  remove_from_wishlist: {
    en: 'Remove from wishlist',
    hi: 'विशलिस्ट से हटाएं',
  },
  station_board_title: {
    en: 'Station Board & Platform Allocation',
    hi: 'स्टेशन बोर्ड एवं प्लेटफॉर्म आवंटन',
  },
  live_timetable: {
    en: 'Live Timetable',
    hi: 'लाइव समय-सारिणी',
  },
  station_board_desc: {
    en: 'Station-specific live platform allocation, 30s central sync & synthesized audio PA broadcasting',
    hi: 'स्टेशन-विशिष्ट लाइव प्लेटफॉर्म आवंटन, 30 सेकंड का स्वचालित सिंक और ऑडियो उद्घोषणा',
  },
  filter_placeholder: {
    en: 'Filter train / name...',
    hi: 'ट्रेन या नाम से खोजें...',
  },
  inbound_arrivals: {
    en: 'Inbound Arrivals',
    hi: 'आने वाली ट्रेनें (Arrivals)',
  },
  outbound_departures: {
    en: 'Outbound Departures',
    hi: 'जाने वाली ट्रेनें (Departures)',
  },
  fetching_timetable: {
    en: 'Fetching station timetable...',
    hi: 'स्टेशन समय-सारिणी प्राप्त हो रही है...',
  },
  view_outbound_departures: {
    en: 'View Outbound Departures',
    hi: 'जाने वाली ट्रेनें देखें',
  },
  view_inbound_arrivals: {
    en: 'View Inbound Arrivals',
    hi: 'आने वाली ट्रेनें देखें',
  },
  via_label: {
    en: 'Via',
    hi: 'वाया',
  },
  direct_express: {
    en: 'Direct Express',
    hi: 'सीधी एक्सप्रेस (Direct)',
  },
  forecasted_eta: {
    en: 'Forecasted (ETA)',
    hi: 'अनुमानित समय (ETA)',
  },
  terminal: {
    en: 'TERMINAL',
    hi: 'टर्मिनल',
  },
  gps_telemetry_title: {
    en: 'REAL-TIME GPS TELEMETRY',
    hi: 'रीयल-टाइम जीपीएस टेलीमेट्री',
  },
  heading_bearing: {
    en: 'Heading / Bearing',
    hi: 'दिशा / बेयरिंग',
  },
  lat_long: {
    en: 'Latitude / Longitude',
    hi: 'अक्षांश / देशांतर',
  },
  distance_to_next: {
    en: 'Distance to Next',
    hi: 'अगले स्टेशन की दूरी',
  },
  next_station_eta: {
    en: 'Next Station / ETA',
    hi: 'अगला स्टेशन / ईटीए',
  },
  fix_timestamp: {
    en: 'Fix Timestamp',
    hi: 'जीपीएस समय (फिक्स)',
  },
  prev_station: {
    en: 'Previous',
    hi: 'पिछला स्टेशन',
  },
  curr_station: {
    en: 'Current',
    hi: 'वर्तमान स्थिति',
  },
  rail_section: {
    en: 'Section',
    hi: 'रेल खंड',
  },
  approaching: {
    en: 'Approaching Station',
    hi: 'स्टेशन के समीप',
  },
  origin_station: {
    en: 'Origin Station',
    hi: 'प्रारंभिक स्टेशन',
  },
  in_transit: {
    en: 'In Transit Section',
    hi: 'मार्ग में (ब्लॉक सेक्शन)',
  },
  mainline_division: {
    en: 'Mainline Block Division',
    hi: 'मुख्य लाइन मण्डल खंड',
  },
  col_actions: {
    en: 'Actions',
    hi: 'कार्रवाई',
  },
  coordinates: {
    en: 'Coordinates',
    hi: 'निर्देशांक',
  },
  zone_label: {
    en: 'Zone',
    hi: 'ज़ोन',
  },
  div_label: {
    en: 'Div',
    hi: 'मण्डल',
  },
  app_subtitle: {
    en: 'Indian Railways ETA Platform',
    hi: 'भारतीय रेल ईटीए प्रणाली',
  },
  dynamic_simulator: {
    en: 'Dynamic Simulator',
    hi: 'गतिशील सिम्युलेटर',
  },
  close_simulator: {
    en: 'Close Simulator',
    hi: 'सिम्युलेटर बंद करें',
  },
  delay_analytics: {
    en: 'Delay Analytics',
    hi: 'विलंब विश्लेषण',
  },
  command_console: {
    en: 'Railway Operations Command Console',
    hi: 'रेलवे संचालन नियंत्रण कंसोल',
  },
  preview_passenger: {
    en: 'Preview Passenger View',
    hi: 'यात्री दृश्य देखें',
  },
  return_operator: {
    en: 'Return to Operator Telemetry Console',
    hi: 'ऑपरेटर कंसोल पर लौटें',
  },
  recenter_train: {
    en: 'Center on Selected Train',
    hi: 'चयनित ट्रेन पर केंद्रित करें',
  },
  recenter_national: {
    en: 'Reset to National View',
    hi: 'राष्ट्रीय दृश्य रीसेट करें',
  },
  open_in_maps: {
    en: 'Open in Maps',
    hi: 'मानचित्र में खोलें',
  },

  // Missing Table & Telemetry Keys
  col_next_station: {
    en: 'Next Station (ETA)',
    hi: 'अगला स्टेशन (ईटीए)',
  },
  col_train: {
    en: 'Train No & Name',
    hi: 'ट्रेन संख्या एवं नाम',
  },
  col_train_id: {
    en: 'Train Identity',
    hi: 'ट्रेन पहचान संख्या',
  },
  heading: {
    en: 'Heading',
    hi: 'दिशा कोण',
  },
  save_journey_title: {
    en: 'Save Journey',
    hi: 'यात्रा सुरक्षित करें',
  },
  saved_in_journeys: {
    en: 'Saved in Journeys',
    hi: 'यात्राओं में सुरक्षित',
  },
  severe_delay: {
    en: 'Severe Delay',
    hi: 'अत्यधिक विलंब',
  },
  stat_speed: {
    en: 'Live Speed',
    hi: 'लाइव गति',
  },
  view_details: {
    en: 'Train Details',
    hi: 'ट्रेन विवरण',
  },

  // Track Diagram & Block Interlocking
  track_diagram_title: {
    en: 'Schematic Block Signaling & Section Progression',
    hi: 'ब्लॉक सिगनलिंग एवं सेक्शन प्रगति',
  },
  track_diagram_desc: {
    en: 'Linear track blocks with interlocking status',
    hi: 'इंटरलाकिंग स्थिति के साथ लीनियर ट्रैक ब्लॉक',
  },
  clear_block: {
    en: 'Clear Block',
    hi: 'क्लीयर ब्लॉक (मार्ग मुक्त)',
  },
  train_active: {
    en: 'Train Active',
    hi: 'ट्रेन सक्रिय (ब्लॉक व्याप्त)',
  },
  upcoming: {
    en: 'Upcoming',
    hi: 'आगामी ब्लॉक',
  },

  // Speedometer & Operational Regimes
  velocity_telemetry: {
    en: 'Velocity Telemetry',
    hi: 'गति टेलीमेट्री',
  },
  max_speed_kmh: {
    en: 'MAX {max} KM/H',
    hi: 'अधिकतम {max} किमी/घंटा',
  },
  station_platform_halt: {
    en: 'STATION PLATFORM / HALT',
    hi: 'स्टेशन प्लेटफॉर्म / ठहराव',
  },
  brakes_applied_halt: {
    en: 'Brakes applied at platform dwell',
    hi: 'प्लेटफॉर्म पर ट्रेन रुकी हुई है',
  },
  restriction_exceeded: {
    en: 'RESTRICTION EXCEEDED',
    hi: 'गति प्रतिबंध का उल्लंघन',
  },
  high_speed_run: {
    en: 'HIGH-SPEED EXPRESS RUN',
    hi: 'हाई-स्पीड एक्सप्रेस चाल',
  },
  optimal_clearance: {
    en: 'Optimal mainline track clearance',
    hi: 'मुख्य लाइन पर इष्टतम ट्रैक क्लीयरेंस',
  },
  line_speed_cruising: {
    en: 'LINE SPEED CRUISING',
    hi: 'सामान्य सेक्शनल गति',
  },
  permissible_limit: {
    en: 'Under permissible sectional limit',
    hi: 'स्वीकृत सेक्शनल सीमा के भीतर',
  },
  approach_caution: {
    en: 'YARD / APPROACH CAUTION',
    hi: 'यार्ड / धीमी गति सावधानी',
  },
  yard_deceleration: {
    en: 'Controlled yard deceleration speed',
    hi: 'नियंत्रित गति पर संचालन',
  },
  section_max: {
    en: 'Section Max',
    hi: 'सेक्शनल अधिकतम',
  },
  speed_compliant: {
    en: 'COMPLIANT',
    hi: 'अनुरूप (स्वीकृत)',
  },
  speed_exceeded: {
    en: 'EXCEEDED',
    hi: 'अतिक्रमण',
  },

  // What-If Simulation Sandbox
  whatif_title: {
    en: 'Interactive "What-If" Operational Sandbox',
    hi: 'इंटरैक्टिव "What-If" परिचालन सिमुलेटर',
  },
  whatif_subtitle: {
    en: 'Simulate perturbations to preview downstream delay impacts',
    hi: 'डाउनस्ट्रीम देरी प्रभावों का पूर्वानुमान लगाने के लिए सिमुलेशन करें',
  },
  whatif_badge: {
    en: 'Live Sandbox',
    hi: 'लाइव सैंडबॉक्स',
  },
  extra_halt_dwell: {
    en: 'Extra Halt Dwell',
    hi: 'अतिरिक्त स्टेशन ठहराव',
  },
  psr_speed_limit: {
    en: 'PSR Speed Limit',
    hi: 'पीएसआर गति प्रतिबंध',
  },
  preceding_gap: {
    en: 'Preceding Gap',
    hi: 'आगे चल रही ट्रेन का अंतर',
  },
  weather_condition_label: {
    en: 'Weather Severity',
    hi: 'मौसम की गंभीरता',
  },
  simulate_btn: {
    en: 'Run Simulation',
    hi: 'सिमुलेशन चलाएं',
  },
  simulating_btn: {
    en: 'Simulating...',
    hi: 'सिमुलेशन जारी...',
  },
  impact_summary: {
    en: 'Delay Impact Forecast',
    hi: 'देरी प्रभाव पूर्वानुमान',
  },
  dest_eta_impact: {
    en: 'Destination ETA Impact',
    hi: 'गंतव्य ईटीए प्रभाव',
  },
  additional_delay: {
    en: 'Additional Delay',
    hi: 'अतिरिक्त विलंब',
  },
  reset_simulation: {
    en: 'Reset Simulation',
    hi: 'रीसेट करें',
  },
  normal_condition: {
    en: 'Normal Weather',
    hi: 'सामान्य मौसम',
  },
  dense_fog: {
    en: 'Dense Fog',
    hi: 'घना कोहरा',
  },
  heavy_rain: {
    en: 'Heavy Rain',
    hi: 'भारी बारिश',
  },

  // Weather Radar & Telemetry
  weather_telemetry_title: {
    en: 'Real-time Weather Telemetry',
    hi: 'रीयल-टाइम मौसम टेलीमेट्री',
  },
  temperature_label: {
    en: 'Temperature',
    hi: 'तापमान',
  },
  rainfall_label: {
    en: 'Rainfall',
    hi: 'वर्षा',
  },
  visibility_label: {
    en: 'Visibility',
    hi: 'दृश्यता',
  },
  wind_speed_label: {
    en: 'Wind Speed',
    hi: 'हवा की गति',
  },
  optimal_weather: {
    en: 'Optimal Weather',
    hi: 'सामान्य अनुकूल मौसम',
  },
  adverse_weather_alert: {
    en: 'Adverse Weather Alert',
    hi: 'प्रतिकूल मौसम चेतावनी',
  },
  weather_conditions_label: {
    en: 'Atmospheric Condition:',
    hi: 'मौसमी स्थिति:',
  },

  // Block Signaling Aspect
  block_signalling_title: {
    en: 'Block Signalling Aspect',
    hi: 'ब्लॉक सिगनलिंग स्थिति',
  },
  realtime_feed: {
    en: 'Real-time Feed',
    hi: 'लाइव फ़ीड',
  },
  current_aspect: {
    en: 'Current Aspect',
    hi: 'वर्तमान सिग्नल',
  },
  speed_authority: {
    en: 'Speed Authority:',
    hi: 'गति प्राधिकार:',
  },
  holding_wait: {
    en: 'Holding Wait:',
    hi: 'सिग्नल प्रतीक्षा:',
  },
  signal_proceed: {
    en: 'Proceed at line speed',
    hi: 'सामान्य गति से आगे बढ़ें',
  },
  signal_caution: {
    en: 'Caution - prepare to stop at next signal',
    hi: 'सावधानी - अगले सिग्नल पर रुकने को तैयार रहें',
  },
  signal_attention: {
    en: 'Attention - run with caution',
    hi: 'ध्यान दें - सतर्कता से चलें',
  },
  signal_danger: {
    en: 'Danger - Stop dead before signal',
    hi: 'खतरा - सिग्नल से पहले रुकें',
  },

  // Corridor View
  hdn_corridor_title: {
    en: 'High Density Network (HDN) Corridor Monitor',
    hi: 'उच्च घनत्व नेटवर्क (HDN) कॉरिडोर मॉनिटर',
  },
  hdn_corridor_desc: {
    en: 'Operating authority partitioned strictly by Railway Zone and Section Divisions',
    hi: 'रेलवे ज़ोन और मंडल अनुसार विभाजित परिचालन नियंत्रण',
  },
  loading_corridors: {
    en: 'Loading Zonal Corridors...',
    hi: 'कॉरिडोर लोड हो रहे हैं...',
  },
  no_corridors: {
    en: 'No Corridors Registered',
    hi: 'इस ज़ोन के लिए कोई कॉरिडोर दर्ज नहीं है',
  },
  traffic_level: {
    en: 'TRAFFIC',
    hi: 'यातायात',
  },
  trunk_section: {
    en: 'Trunk Section',
    hi: 'ट्रंक सेक्शन',
  },
  speed_limit_label: {
    en: 'Speed Limit:',
    hi: 'गति सीमा:',
  },
  active_trains_count: {
    en: 'Active Coaching Trains on Section:',
    hi: 'सेक्शन पर सक्रिय कोचिंग ट्रेनें:',
  },
  headway_progression_title: {
    en: 'Live Train Separation & Headway Progression',
    hi: 'लाइव ट्रेन अलगाव एवं हेडवे प्रगति',
  },
  col_forecast_eta: {
    en: 'Forecast Destination ETA',
    hi: 'अनुमानित गंतव्य ईटीए',
  },

  // Simulation Presets
  scenarios_trigger_title: {
    en: 'Operational Scenarios (1-Click Trigger)',
    hi: 'परिचालन परिदृश्य (1-क्लिक ट्रिगर)',
  },
  preset_monsoon_title: {
    en: 'Monsoon PSR',
    hi: 'मानसून पीएसआर',
  },
  preset_monsoon_desc: {
    en: 'Heavy rainfall with 30 km/h speed restriction',
    hi: 'भारी बारिश के साथ 30 किमी/घंटा गति प्रतिबंध',
  },
  preset_fog_title: {
    en: 'HDN Winter Fog',
    hi: 'एचडीएन शीतकालीन कोहरा',
  },
  preset_fog_desc: {
    en: 'Dense fog, visibility < 200m & caution signals',
    hi: 'घना कोहरा, दृश्यता < 200 मी और सावधानी सिग्नल',
  },
  preset_signal_fail_title: {
    en: 'Signal Block Failure',
    hi: 'सिग्नल ब्लॉक विफलता',
  },
  preset_signal_fail_desc: {
    en: 'Red signal hold with 4 trains ahead',
    hi: 'लाल सिग्नल पर 4 ट्रेनें कतारबद्ध',
  },
  preset_recovery_title: {
    en: 'Corridor Recovery',
    hi: 'कॉरिडोर रिकवरी',
  },
  preset_recovery_desc: {
    en: 'Clear Green block, 130 km/h line speed',
    hi: 'क्लीयर ग्रीन ब्लॉक, 130 किमी/घंटा सामान्य गति',
  },

  // Persona / Role Switcher Modal
  switch_persona_title: {
    en: 'Switch Operating Persona',
    hi: 'ऑपरेटिंग भूमिका बदलें',
  },
  switch_persona_desc: {
    en: 'Select any role to preview tailored railway operational authority',
    hi: 'अनुकूलित रेलवे परिचालन अधिकार देखने के लिए कोई भी भूमिका चुनें',
  },
  done_btn: {
    en: 'Done',
    hi: 'संपन्न',
  },
  demo_mode_footer: {
    en: 'Evaluation Demo Mode • Instant Role Transition',
    hi: 'डेमो मूल्यांकन मोड • त्वरित भूमिका परिवर्तन',
  },

  // Notification Center
  alerts_visited_title: {
    en: 'Your Visited Trains Alerts',
    hi: 'आपके द्वारा देखी गई ट्रेनों के अलर्ट',
  },
  alerts_operational_title: {
    en: 'Operational Advisories',
    hi: 'परिचालन परामर्श',
  },
  no_recent_views: {
    en: 'No recent train views',
    hi: 'कोई हालिया ट्रेन नहीं देखी गई',
  },
  no_recent_views_desc: {
    en: 'Click any train to track its arrival and platform alerts.',
    hi: 'आगमन और प्लेटफ़ॉर्म अलर्ट देखने के लिए किसी भी ट्रेन पर क्लिक करें।',
  },
  track_live: {
    en: 'Track Live',
    hi: 'लाइव ट्रैक करें',
  },
  tracking_label: {
    en: 'Tracking:',
    hi: 'ट्रैकिंग:',
  },
  last_viewed_suffix: {
    en: 'Viewed',
    hi: 'ट्रेनें देखी गईं',
  },
  active_advisories_suffix: {
    en: 'Active',
    hi: 'सक्रिय',
  },
  platform_allocated_prefix: {
    en: 'Platform Allocated:',
    hi: 'आवंटित प्लेटफ़ॉर्म:',
  },
  current_section: {
    en: 'Current Section',
    hi: 'वर्तमान सेक्शन',
  },
  scheduled_short: {
    en: 'Sched',
    hi: 'निर्धारित',
  },
  sec_speed_profile_title: {
    en: 'Sectional Speed & Kinetic Velocity Profile',
    hi: 'सेक्शनल गति एवं काइनेटिक वेलोसिटी प्रोफाइल',
  },
  sec_speed_profile_desc: {
    en: 'Track speed compliance vs Maximum Permissible Speed (MPS 130 km/h) along route sections',
    hi: 'मार्ग सेक्शनों पर अधिकतम स्वीकृत गति (MPS 130 किमी/घंटा) की तुलना में गति अनुपालन',
  },
  permissible_mps: {
    en: 'Permissible Speed (MPS)',
    hi: 'स्वीकृत अधिकतम गति (MPS)',
  },
  hist_section_avg: {
    en: 'Historical Section Avg',
    hi: 'ऐतिहासिक सेक्शन औसत',
  },
  pred_section_speed: {
    en: 'Predicted Section Speed',
    hi: 'अनुमानित सेक्शन गति',
  },
  train_geolocation_title: {
    en: 'Train Live Geolocation on Section Track',
    hi: 'सेक्शन ट्रैक पर ट्रेन की लाइव भू-स्थिति',
  },
  prediction_confidence_title: {
    en: 'Prediction Confidence',
    hi: 'पूर्वानुमान विश्वसनीयता',
  },
  high_confidence_note: {
    en: 'High reliability based on historical sectional model',
    hi: 'ऐतिहासिक सेक्शनल मॉडल पर आधारित उच्च विश्वसनीयता',
  },
  low_confidence_note: {
    en: 'Variance elevated due to weather or speed restrictions',
    hi: 'मौसम या गति प्रतिबंधों के कारण विचलन में वृद्धि',
  },
  dynamic_schedule_progression: {
    en: 'Station-by-Station Dynamic Schedule & Forecast Progression',
    hi: 'स्टेशन-दर-स्टेशन गतिशील समय-सारिणी एवं पूर्वानुमान प्रगति',
  },
  simulation_active: {
    en: 'Simulation Active',
    hi: 'सिमुलेशन सक्रिय',
  },
  dynamic_control_title: {
    en: 'Dynamic Perturbation & Sectional Control',
    hi: 'डायनामिक विचलन एवं सेक्शनल नियंत्रण',
  },
  ops_testing_mode: {
    en: 'Operations Testing Mode',
    hi: 'परिचालन परीक्षण मोड',
  },
  forecast_range: {
    en: 'Forecast Range',
    hi: 'पूर्वानुमान सीमा',
  },
  apply_changes_reforecast: {
    en: 'Apply Changes & Re-Forecast Dynamic ETA',
    hi: 'परिवर्तन लागू करें और डायनामिक ईटीए पुनः अनुमानित करें',
  },
};

// Comprehensive Dictionary for all 34 Trains in Indian Railways Dataset
export const TRAIN_NAMES_HI: Record<string, string> = {
  'Prayagraj Express': 'प्रयागराज एक्सप्रेस',
  'Vande Bharat Express': 'वंदे भारत एक्सप्रेस',
  'Howrah Rajdhani Express': 'हावड़ा राजधानी एक्सप्रेस',
  'Prayagraj Humsafar Express': 'प्रयागराज हमसफ़र एक्सप्रेस',
  'Sangam Express': 'संगम एक्सप्रेस',
  'Shiv Ganga Express': 'शिव गंगा एक्सप्रेस',
  'Bhopal Shatabdi Express': 'भोपाल शताब्दी एक्सप्रेस',
  'Lucknow Shatabdi Express': 'लखनऊ शताब्दी एक्सप्रेस',
  'Dibrugarh Rajdhani Express': 'डिब्रूगढ़ राजधानी एक्सप्रेस',
  'Kalka Shatabdi Express': 'कालका शताब्दी एक्सप्रेस',
  'Chennai Rajdhani Express': 'चेन्नई राजधानी एक्सप्रेस',
  'Gatimaan Express': 'गतिमान एक्सप्रेस',
  'Gatimaan Express (Return)': 'गतिमान एक्सप्रेस (वापसी)',
  'Mahakaushal Express': 'महाकौशल एक्सप्रेस',
  'Agra Cantt - Jhansi Express': 'आगरा कैंट - झांसी एक्सप्रेस',
  'Shaan-e-Bhopal Express': 'शान-ए-भोपाल एक्सप्रेस',
  'Taj Express': 'ताज एक्सप्रेस',
  'Karnataka Express': 'कर्नाटक एक्सप्रेस',
  'Grand Trunk Express': 'ग्रैंड ट्रंक एक्सप्रेस',
  'Telangana Express': 'तेलंगाना एक्सप्रेस',
  'Punjab Mail': 'पंजाब मेल',
  'Jhelum Express': 'झेलम एक्सप्रेस',
  'Patna Rajdhani Express': 'पटना राजधानी एक्सप्रेस',
  'Sampoorna Kranti Express': 'सम्पूर्ण क्रांति एक्सप्रेस',
  'Patna - Mumbai LTT Express': 'पटना - मुंबई एलटीटी एक्सप्रेस',
  'Sanghamitra Express': 'संघमित्रा एक्सप्रेस',
  'Pataliputra - Mumbai LTT Superfast': 'पाटलिपुत्र - मुंबई एलटीटी सुपरफास्ट',
  'Mumbai Rajdhani Express': 'मुंबई राजधानी एक्सप्रेस',
  'Mumbai Rajdhani (Down)': 'मुंबई राजधानी (डाउन)',
  'August Kranti Rajdhani': 'अगस्त क्रांति राजधानी',
  'August Kranti Rajdhani (Down)': 'अगस्त क्रांति राजधानी (डाउन)',
  'Howrah Rajdhani (Down)': 'हावड़ा राजधानी (डाउन)',
  'Sealdah Duronto Express': 'सियालदह दुरंतो एक्सप्रेस',
  'New Delhi - Howrah Duronto': 'नई दिल्ली - हावड़ा दुरंतो',
};

// Comprehensive Dictionary for Indian Railways Stations
export const STATION_NAMES_HI: Record<string, string> = {
  'ALL TERMINALS': 'सभी टर्मिनल (संपूर्ण भारतीय रेल)',
  'New Delhi': 'नई दिल्ली',
  'NDLS': 'नई दिल्ली (NDLS)',
  'Sealdah': 'सियालदह',
  'SDAH': 'सियालदह (SDAH)',
  'Howrah Jn': 'हावड़ा जं.',
  'Howrah': 'हावड़ा',
  'HWH': 'हावड़ा (HWH)',
  'Kanpur Central': 'कानपुर सेंट्रल',
  'CNB': 'कानपुर सेंट्रल (CNB)',
  'Prayagraj Jn': 'प्रयागराज जं.',
  'Prayagraj': 'प्रयागराज',
  'PRYJ': 'प्रयागराज (PRYJ)',
  'Varanasi Jn': 'वाराणसी जं.',
  'Varanasi': 'वाराणसी',
  'BSB': 'वाराणसी (BSB)',
  'Banaras': 'बनारस',
  'BSBS': 'बनारस (BSBS)',
  'Subedarganj': 'सूबेदारगंज',
  'SFG': 'सूबेदारगंज (SFG)',
  'Meerut City': 'मेरठ सिटी',
  'MTC': 'मेरठ सिटी (MTC)',
  'Rani Kamlapati': 'रानी कमलापति',
  'RKMP': 'रानी कमलापति (RKMP)',
  'Lucknow Jn': 'लखनऊ जं.',
  'Lucknow': 'लखनऊ',
  'LJN': 'लखनऊ जं. (LJN)',
  'LKO': 'लखनऊ (LKO)',
  'Dibrugarh': 'डिब्रूगढ़',
  'DBRG': 'डिब्रूगढ़ (DBRG)',
  'Kalka': 'कालका',
  'KLK': 'कालका (KLK)',
  'Hazrat Nizamuddin': 'हज़रत निज़ामुद्दीन',
  'NZM': 'हज़रत निज़ामुद्दीन (NZM)',
  'Chennai Central': 'चेन्नई सेंट्रल',
  'MAS': 'चेन्नई सेंट्रल (MAS)',
  'Agra Cantt': 'आगरा कैंट',
  'AGC': 'आगरा कैंट (AGC)',
  'Jabalpur': 'जबलपुर',
  'JBP': 'जबलपुर (JBP)',
  'Jhansi Jn': 'झांसी जं.',
  'Jhansi': 'झांसी',
  'JHS': 'झांसी (JHS)',
  'VGLJ': 'वीरांगना लक्ष्मीबाई झांसी (VGLJ)',
  'Bhopal Jn': 'भोपाल जं.',
  'Bhopal': 'भोपाल',
  'BPL': 'भोपाल (BPL)',
  'KSR Bengaluru': 'केएसआर बेंगलुरु',
  'Bengaluru City': 'केएसआर बेंगलुरु',
  'SBC': 'केएसआर बेंगलुरु (SBC)',
  'Hyderabad': 'हैदराबाद',
  'HYB': 'हैदराबाद (HYB)',
  'Firozpur Cantt': 'फिरोज़पुर कैंट',
  'FZR': 'फिरोज़पुर कैंट (FZR)',
  'Mumbai CSMT': 'मुंबई सीएसएमटी',
  'CSMT': 'मुंबई सीएसएमटी (CSMT)',
  'Mumbai Central': 'मुंबई सेंट्रल',
  'MMCT': 'मुंबई सेंट्रल (MMCT)',
  'BCT': 'मुंबई सेंट्रल (BCT)',
  'Jammu Tawi': 'जम्मू तवी',
  'JAT': 'जम्मू तवी (JAT)',
  'Pune Jn': 'पुणे जं.',
  'Pune': 'पुणे',
  'PUNE': 'पुणे (PUNE)',
  'Rajendra Nagar': 'राजेन्द्र नगर',
  'RJPB': 'राजेन्द्र नगर (RJPB)',
  'Patna Jn': 'पटना जं.',
  'Patna': 'पटना',
  'PNBE': 'पटना (PNBE)',
  'Pataliputra': 'पाटलिपुत्र जं.',
  'PPTA': 'पाटलिपुत्र (PPTA)',
  'Lokmanya Tilak Terminus': 'लोकमान्य तिलक टर्मिनस',
  'LTT': 'लोकमान्य तिलक टर्मिनस (LTT)',
  'Danapur': 'दानापुर',
  'DNR': 'दानापुर (DNR)',
  'Buxar': 'बक्सर',
  'BXR': 'बक्सर (BXR)',
  'Pt Deen Dayal Upadhyaya': 'पं. दीन दयाल उपाध्याय जं.',
  'Pt. Deen Dayal Upadhyaya Jn': 'पं. दीन दयाल उपाध्याय जं.',
  'DDU': 'पं. दीन दयाल उपाध्याय (DDU)',
  'Mughal Sarai Jn': 'मुगलसराय जं.',
  'MGS': 'मुगलसराय (MGS)',
  'Dhanbad Jn': 'धनबाद जं.',
  'Dhanbad': 'धनबाद',
  'DHN': 'धनबाद (DHN)',
  'Asansol Jn': 'आसनसोल जं.',
  'Asansol': 'आसनसोल',
  'ASN': 'आसनसोल (ASN)',
  'Barddhaman Jn': 'बर्द्धमान जं.',
  'Barddhaman': 'बर्द्धमान',
  'BWN': 'बर्द्धमान (BWN)',
  'Gomoh Jn': 'गोमो जं.',
  'GMO': 'गोमो (GMO)',
  'Koderma': 'कोडरमा',
  'KODR': 'कोडरमा (KODR)',
  'Gaya Jn': 'गया जं.',
  'GYA': 'गया (GYA)',
  'Vadodara Jn': 'वडोदरा जं.',
  'Vadodara': 'वडोदरा',
  'BRC': 'वडोदरा (BRC)',
  'Ratlam Jn': 'रतलाम जं.',
  'Ratlam': 'रतलाम',
  'RTM': 'रतलाम (RTM)',
  'Kota Jn': 'कोटा जं.',
  'Kota': 'कोटा',
  'KOTA': 'कोटा (KOTA)',
  'Sawai Madhopur': 'सवाई माधोपुर',
  'SWM': 'सवाई माधोपुर (SWM)',
  'Mathura Jn': 'मथुरा जं.',
  'Mathura': 'मथुरा',
  'MTJ': 'मथुरा (MTJ)',
  'Ghaziabad': 'गाज़ियाबाद',
  'GZB': 'गाज़ियाबाद (GZB)',
  'Gwalior': 'ग्वालियर',
  'Gwalior Jn': 'ग्वालियर जं.',
  'GWL': 'ग्वालियर (GWL)',
  'Aligarh Jn': 'अलीगढ़ जं.',
  'Aligarh': 'अलीगढ़',
  'ALJN': 'अलीगढ़ (ALJN)',
  'Tundla Jn': 'टूंडला जं.',
  'Tundla': 'टूंडला',
  'TDL': 'टूंडला (TDL)',
  'Fatehpur': 'फतेहपुर',
  'FTP': 'फतेहपुर (FTP)',
  'Mirzapur': 'मिर्ज़ापुर',
  'MZP': 'मिर्ज़ापुर (MZP)',
  'Moradabad': 'मुरादाबाद',
  'MB': 'मुरादाबाद (MB)',
  'Bareilly': 'बरेली',
  'BE': 'बरेली (BE)',
  'Gorakhpur Jn': 'गोरखपुर जं.',
  'Gorakhpur': 'गोरखपुर',
  'GKP': 'गोरखपुर (GKP)',
  'Muzaffarpur Jn': 'मुज़फ़्फ़रपुर जं.',
  'MFP': 'मुज़फ़्फ़रपुर (MFP)',
  'Dholpur': 'धौलपुर',
  'DHO': 'धौलपुर (DHO)',
  'Morena': 'मुरैना',
  'MRA': 'मुरैना (MRA)',
  'Vidisha': 'विदिशा',
  'VID': 'विदिशा (VID)',
  'Bina Jn': 'बीना जं.',
  'Bina': 'बीना',
  'BIR': 'बीना (BIR)',
  'Nagpur Jn': 'नागपुर जं.',
  'Nagpur': 'नागपुर',
  'NGP': 'नागपुर (NGP)',
  'Surat': 'सूरत',
  'ST': 'सूरत (ST)',
  'Vijayawada Jn': 'विजयवाड़ा जं.',
  'Vijayawada': 'विजयवाड़ा',
  'BZA': 'विजयवाड़ा (BZA)',
  'Jaipur Jn': 'जयपुर जं.',
  'Jaipur': 'जयपुर',
  'JP': 'जयपुर (JP)',
  'Ahmedabad Jn': 'अहमदाबाद जं.',
  'Ahmedabad': 'अहमदाबाद',
  'ADI': 'अहमदाबाद (ADI)',
  'Ambala Cantt': 'अंबाला कैंट',
  'Ambala': 'अंबाला',
  'UMB': 'अंबाला (UMB)',
  'Chandigarh': 'चंडीगढ़',
  'CDG': 'चंडीगढ़ (CDG)',
  'Amritsar Jn': 'अमृतसर जं.',
  'Amritsar': 'अमृतसर',
  'ASR': 'अमृतसर (ASR)',
  'Mumbai LTT': 'मुंबई एलटीटी',
  'Pataliputra Jn': 'पाटलिपुत्र जं.',
  'SMVT Bengaluru': 'एसएमवीटी बेंगलुरु',
  'SMVB': 'एसएमवीटी बेंगलुरु (SMVB)',
  'Mainline Division': 'मेनलाइन मंडल',
  'Station': 'स्टेशन',
  'Next Station': 'अगला स्टेशन',
};

// Word replacements for dynamic token fallback in train names
const TRAIN_WORDS_HI: [RegExp, string][] = [
  [/\bVande Bharat Express\b/gi, 'वंदे भारत एक्सप्रेस'],
  [/\bVande Bharat\b/gi, 'वंदे भारत'],
  [/\bRajdhani Express\b/gi, 'राजधानी एक्सप्रेस'],
  [/\bRajdhani\b/gi, 'राजधानी'],
  [/\bShatabdi Express\b/gi, 'शताब्दी एक्सप्रेस'],
  [/\bShatabdi\b/gi, 'शताब्दी'],
  [/\bDuronto Express\b/gi, 'दुरंतो एक्सप्रेस'],
  [/\bDuronto\b/gi, 'दुरंतो'],
  [/\bHumsafar Express\b/gi, 'हमसफ़र एक्सप्रेस'],
  [/\bHumsafar\b/gi, 'हमसफ़र'],
  [/\bGatimaan Express\b/gi, 'गतिमान एक्सप्रेस'],
  [/\bGatimaan\b/gi, 'गतिमान'],
  [/\bGarib Rath\b/gi, 'गरीब रथ'],
  [/\bJan Shatabdi\b/gi, 'जन शताब्दी'],
  [/\bSampoorna Kranti Express\b/gi, 'सम्पूर्ण क्रांति एक्सप्रेस'],
  [/\bSampoorna Kranti\b/gi, 'सम्पूर्ण क्रांति'],
  [/\bGrand Trunk Express\b/gi, 'ग्रैंड ट्रंक एक्सप्रेस'],
  [/\bGrand Trunk\b/gi, 'ग्रैंड ट्रंक'],
  [/\bAugust Kranti Rajdhani\b/gi, 'अगस्त क्रांति राजधानी'],
  [/\bAugust Kranti\b/gi, 'अगस्त क्रांति'],
  [/\bShaan-e-Bhopal\b/gi, 'शान-ए-भोपाल'],
  [/\bMahakaushal Express\b/gi, 'महाकौशल एक्सप्रेस'],
  [/\bMahakaushal\b/gi, 'महाकौशल'],
  [/\bSanghamitra Express\b/gi, 'संघमित्रा एक्सप्रेस'],
  [/\bSanghamitra\b/gi, 'संघमित्रा'],
  [/\bShiv Ganga Express\b/gi, 'शिव गंगा एक्सप्रेस'],
  [/\bShiv Ganga\b/gi, 'शिव गंगा'],
  [/\bPrayagraj Express\b/gi, 'प्रयागराज एक्सप्रेस'],
  [/\bPrayagraj Humsafar Express\b/gi, 'प्रयागराज हमसफ़र एक्सप्रेस'],
  [/\bPrayagraj\b/gi, 'प्रयागराज'],
  [/\bSealdah\b/gi, 'सियालदह'],
  [/\bHowrah\b/gi, 'हावड़ा'],
  [/\bNew Delhi\b/gi, 'नई दिल्ली'],
  [/\bDelhi\b/gi, 'दिल्ली'],
  [/\bMumbai\b/gi, 'मुंबई'],
  [/\bPatna\b/gi, 'पटना'],
  [/\bPataliputra\b/gi, 'पाटलिपुत्र'],
  [/\bBhopal\b/gi, 'भोपाल'],
  [/\bLucknow\b/gi, 'लखनऊ'],
  [/\bKanpur\b/gi, 'कानपुर'],
  [/\bVaranasi\b/gi, 'वाराणसी'],
  [/\bBanaras\b/gi, 'बनारस'],
  [/\bAgra Cantt\b/gi, 'आगरा कैंट'],
  [/\bAgra\b/gi, 'आगरा'],
  [/\bJhansi\b/gi, 'झांसी'],
  [/\bKalka\b/gi, 'कालका'],
  [/\bChennai\b/gi, 'चेन्नई'],
  [/\bKarnataka\b/gi, 'कर्नाटक'],
  [/\bTelangana\b/gi, 'तेलंगाना'],
  [/\bPunjab\b/gi, 'पंजाब'],
  [/\bJhelum\b/gi, 'झेलम'],
  [/\bDibrugarh\b/gi, 'डिब्रूगढ़'],
  [/\bSangam\b/gi, 'संगम'],
  [/\bTaj\b/gi, 'ताज'],
  [/\bLTT\b/gi, 'एलटीटी'],
  [/\bSuperfast\b/gi, 'सुपरफास्ट'],
  [/\bExpress\b/gi, 'एक्सप्रेस'],
  [/\bExp\b/gi, 'एक्सप्रेस'],
  [/\bMail\b/gi, 'मेल'],
  [/\bSpecial\b/gi, 'स्पेशल'],
  [/\bIntercity\b/gi, 'इंटरसिटी'],
  [/\bPassenger\b/gi, 'पैसेंजर'],
  [/\bLocal\b/gi, 'लोकल'],
  [/\bTejas\b/gi, 'तेजस'],
  [/\bAntyodaya\b/gi, 'अंत्योदय'],
  [/\bAmrit Bharat\b/gi, 'अमृत भारत'],
  [/\b\(Down\)\b/gi, '(डाउन)'],
  [/\b\(Return\)\b/gi, '(वापसी)'],
  [/\b\(Up\)\b/gi, '(अप)'],
];

/**
 * Translates train names dynamically based on the active language.
 */
export function translateTrainName(name?: string | null, lang: Language = 'en'): string {
  if (!name) return '';
  if (lang === 'en') return name;

  // Normalize en-dashes/em-dashes and trim
  const trimmed = name.trim().replace(/[–—]/g, '-');

  // 1. Check if name starts with train number, e.g. "#12259 Sealdah Duronto Express" or "12259 Sealdah Duronto Express"
  const leadingNumMatch = trimmed.match(/^#?(\d{4,5})\s*[-:]?\s*(.+)$/);
  if (leadingNumMatch) {
    const trainNum = leadingNumMatch[1];
    const baseName = leadingNumMatch[2].trim();
    if (!baseName) return `#${trainNum}`;
    return `#${trainNum} ${translateTrainName(baseName, lang)}`;
  }

  // 2. Check if name ends with train number, e.g. "Sealdah Duronto Express (#12259)" or "Sealdah Duronto Express (12259)"
  const trailingParenNum = trimmed.match(/^(.*?)\s*\(#?(\d{4,5})\)$/);
  if (trailingParenNum) {
    const baseName = trailingParenNum[1].trim();
    const trainNum = trailingParenNum[2];
    return `${translateTrainName(baseName, lang)} (#${trainNum})`;
  }

  const trailingDashNum = trimmed.match(/^(.*?)\s*[-:]\s*#?(\d{4,5})$/);
  if (trailingDashNum) {
    const baseName = trailingDashNum[1].trim();
    const trainNum = trailingDashNum[2];
    return `${translateTrainName(baseName, lang)} (#${trainNum})`;
  }

  // 3. Exact match in dictionary
  if (TRAIN_NAMES_HI[trimmed]) {
    return TRAIN_NAMES_HI[trimmed];
  }

  // 4. Case-insensitive exact match
  for (const [enKey, hiVal] of Object.entries(TRAIN_NAMES_HI)) {
    if (enKey.toLowerCase() === trimmed.toLowerCase()) {
      return hiVal;
    }
  }

  // 5. Check if base name without suffix e.g. "(Down)" or "(Return)"
  const suffixMatch = trimmed.match(/^(.*?)\s*\((Down|Up|Return|Special)\)$/i);
  if (suffixMatch) {
    const base = suffixMatch[1].trim();
    const sfx = suffixMatch[2].toLowerCase();
    const sfxHi = sfx === 'down' ? '(डाउन)' : sfx === 'up' ? '(अप)' : sfx === 'return' ? '(वापसी)' : '(स्पेशल)';
    return `${translateTrainName(base, lang)} ${sfxHi}`;
  }

  // 6. Dynamic token-based translation fallback
  let result = trimmed;
  for (const [regex, replacement] of TRAIN_WORDS_HI) {
    result = result.replace(regex, replacement);
  }

  // 7. Also replace any station names inside the train name if applicable
  for (const [stnEn, stnHi] of Object.entries(STATION_NAMES_HI)) {
    if (!stnEn.includes('(') && result.toLowerCase().includes(stnEn.toLowerCase())) {
      const cleanHi = stnHi.replace(/\s*\([^)]+\)$/, '');
      const re = new RegExp(`\\b${stnEn}\\b`, 'gi');
      result = result.replace(re, cleanHi);
    }
  }

  return result;
}

/**
 * Translates station names dynamically (with code preserved) based on active language.
 */
export function translateStationName(station?: string | null, lang: Language = 'en'): string {
  if (!station) return '';
  if (lang === 'en') return station;

  const trimmed = station.trim();

  // 1. Check dynamic prefix like "Near X", "At X", "Approaching X", "Between X and Y"
  const betweenMatch = trimmed.match(/^Between\s+(.*?)\s+and\s+(.*)$/i);
  if (betweenMatch) {
    const stn1 = betweenMatch[1].trim();
    const stn2 = betweenMatch[2].trim();
    return `${translateStationName(stn1, lang)} और ${translateStationName(stn2, lang)} के बीच`;
  }

  const fromToMatch = trimmed.match(/^From\s+(.*?)\s+to\s+(.*)$/i);
  if (fromToMatch) {
    const stn1 = fromToMatch[1].trim();
    const stn2 = fromToMatch[2].trim();
    return `${translateStationName(stn1, lang)} से ${translateStationName(stn2, lang)}`;
  }

  const platformMatch = trimmed.match(/^Station\s+Platform\s+(.*)$/i);
  if (platformMatch) {
    const stn = platformMatch[1].trim();
    return `${translateStationName(stn, lang)} स्टेशन प्लेटफॉर्म`;
  }

  const prefixMatch = trimmed.match(/^(Near|At|Approaching|Towards)\s+(.*)$/i);
  if (prefixMatch) {
    const pfx = prefixMatch[1].toLowerCase();
    const stn = prefixMatch[2].trim();
    const trans = translateStationName(stn, lang);
    if (pfx === 'near') return `${trans} के पास`;
    if (pfx === 'at') return `${trans} पर`;
    if (pfx === 'approaching') return `${trans} की ओर`;
    if (pfx === 'towards') return `${trans} की ओर`;
  }

  // 2. Check exact match
  if (STATION_NAMES_HI[trimmed]) {
    return STATION_NAMES_HI[trimmed];
  }

  // 3. Match "NAME (CODE)" pattern
  const parenMatch = trimmed.match(/^(.*?)\s*\(([^)]+)\)$/);
  if (parenMatch) {
    const namePart = parenMatch[1].trim();
    const codePart = parenMatch[2].trim().toUpperCase();

    // Look up namePart case-insensitively
    let translatedName = namePart;
    for (const [enKey, hiVal] of Object.entries(STATION_NAMES_HI)) {
      if (enKey.toLowerCase() === namePart.toLowerCase()) {
        translatedName = hiVal.replace(/\s*\([^)]+\)$/, ''); // strip code if in dictionary
        break;
      }
    }
    return `${translatedName} (${codePart})`;
  }

  // 4. Case-insensitive lookup
  for (const [enKey, hiVal] of Object.entries(STATION_NAMES_HI)) {
    if (enKey.toLowerCase() === trimmed.toLowerCase()) {
      return hiVal;
    }
  }

  // 5. Strip "Station" or "Terminal" suffix and re-check
  const stationSuffixMatch = trimmed.match(/^(.*?)\s+(Station|Terminal)$/i);
  if (stationSuffixMatch) {
    const baseStn = stationSuffixMatch[1].trim();
    const transBase = translateStationName(baseStn, lang);
    if (transBase !== baseStn) {
      return transBase;
    }
  }

  return trimmed;
}

/**
 * Translates common train operational status text
 */
export function translateStatus(status?: string | null, lang: Language = 'en'): string {
  if (!status) return '';
  if (lang === 'en') return status;

  const statusMap: Record<string, string> = {
    'RIGHT TIME': 'सही समय',
    'Right Time': 'सही समय',
    'ON TIME': 'समय पर',
    'On Time': 'समय पर',
    'ON_TIME': 'समय पर',
    'RUNNING LATE': 'देरी से',
    'Late': 'देरी से',
    'DELAYED': 'विलंबित',
    'Delayed': 'विलंबित',
    'SEVERELY DELAYED': 'अत्यधिक विलंबित',
    'SEVERELY_DELAYED': 'अत्यधिक विलंबित',
    'Halted at Station': 'स्टेशन पर खड़ी है',
    'HALTED': 'स्टेशन पर खड़ी है',
    'Halted': 'स्टेशन पर खड़ी है',
    'RUNNING': 'चल रही है',
    'Running': 'चल रही है',
    'Departed': 'प्रस्थान कर चुकी',
    'DEPARTED': 'प्रस्थान कर चुकी',
    'Next Stop': 'अगला स्टॉप',
    'Normal': 'सामान्य',
    'Clear': 'साफ़',
    'Moderate': 'मध्यम',
    'MODERATE': 'मध्यम',
    'Heavy': 'भारी',
    'HIGH': 'उच्च',
    'SEVERE': 'गंभीर',
    'LOW': 'सामान्य',
    'Superfast': 'सुपरफास्ट',
    'Express': 'एक्सप्रेस',
    'Rajdhani': 'राजधानी',
    'Shatabdi': 'शताब्दी',
    'Duronto': 'दुरंतो',
    'Vande Bharat': 'वंदे भारत',
    'Humsafar': 'हमसफ़र',
    'Gatimaan': 'गतिमान',
    'Mail': 'मेल',
    'Special': 'स्पेशल',
  };

  return statusMap[status] || status;
}

/**
 * Translates running days string (e.g. "Daily", "Mon, Wed, Fri") into Hindi.
 */
export function translateRunningDays(days?: string | null, lang: Language = 'en'): string {
  if (!days) return '';
  if (lang === 'en') return days;

  const trimmed = days.trim();
  if (/^daily$/i.test(trimmed)) return 'दैनिक (प्रतिदिन)';
  if (/^all days$/i.test(trimmed)) return 'सभी दिन';

  const dayMap: Record<string, string> = {
    'mon': 'सोम',
    'monday': 'सोमवार',
    'tue': 'मंगल',
    'tuesday': 'मंगलवार',
    'wed': 'बुध',
    'wednesday': 'बुधवार',
    'thu': 'गुरु',
    'thursday': 'गुरुवार',
    'fri': 'शुक्र',
    'friday': 'शुक्रवार',
    'sat': 'शनि',
    'saturday': 'शनिवार',
    'sun': 'रवि',
    'sunday': 'रविवार',
    'except': 'को छोड़कर',
  };

  let result = trimmed;
  for (const [enDay, hiDay] of Object.entries(dayMap)) {
    const re = new RegExp(`\\b${enDay}\\b`, 'gi');
    result = result.replace(re, hiDay);
  }
  return result;
}

/**
 * Translates a comma or hyphen-separated list of stations/codes (e.g. "BWN, DHN, GAYA" or "SDAH - NDLS")
 */
export function translateStationList(list?: string | null, lang: Language = 'en'): string {
  if (!list) return '';
  if (lang === 'en') return list;

  // Split by comma
  if (list.includes(',')) {
    return list
      .split(',')
      .map(part => translateStationName(part.trim(), lang))
      .join(', ');
  }

  // Split by arrow or hyphen
  if (list.includes('→')) {
    return list
      .split('→')
      .map(part => translateStationName(part.trim(), lang))
      .join(' → ');
  }

  if (list.includes(' - ')) {
    return list
      .split(' - ')
      .map(part => translateStationName(part.trim(), lang))
      .join(' - ');
  }

  return translateStationName(list, lang);
}


