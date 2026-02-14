import 'package:flutter/material.dart';
import '../models/lead.dart';

class UserService extends ChangeNotifier {
  static final UserService _instance = UserService._internal();

  factory UserService() {
    return _instance;
  }

  UserService._internal() {
    _generateMockData();
  }

  List<Lead> _leads = [];

  List<Lead> get leads => List.unmodifiable(_leads);

  // --- User Settings ---
  String _welcomeMessage =
      "Hi, thank you for contacting DealSignal. How can we help you with your property search?";
  String get welcomeMessage => _welcomeMessage;

  void updateWelcomeMessage(String message) {
    _welcomeMessage = message;
    notifyListeners();
  }

  // --- Logic Rules ---
  static const double _hotLeadThreshold = 5000000; // 50 Lakhs

  LeadStatus _qualifyLead(LeadIntent intent, double budget) {
    if (intent == LeadIntent.rent) {
      return LeadStatus.cold;
    } else if (intent == LeadIntent.buy) {
      if (budget >= _hotLeadThreshold) {
        return LeadStatus.hot;
      } else {
        return LeadStatus.warm;
      }
    }
    return LeadStatus.cold; // Fallback
  }

  void _generateMockData() {
    _leads = [
      Lead(
        id: '1',
        name: 'Rahul Sharma',
        phone: '+91 98765 43210',
        intent: LeadIntent.buy,
        budgetValue: 15000000,
        budgetLabel: '₹1.5 Cr',
        location: 'Koramangala',
        propertyType: '3BHK Apartment',
        status: LeadStatus.hot,
        source: LeadSource.whatsapp,
        createdTime: DateTime.now().subtract(const Duration(minutes: 15)),
      ),
      Lead(
        id: '2',
        name: 'Priya Singh',
        phone: '+91 87654 32109',
        intent: LeadIntent.buy,
        budgetValue: 8500000,
        budgetLabel: '₹85 Lakhs',
        location: 'Whitefield',
        propertyType: '2BHK Apartment',
        status: LeadStatus
            .hot, // Override for demo variety if needed, but logic says HOT
        source: LeadSource.whatsapp,
        createdTime: DateTime.now().subtract(const Duration(hours: 2)),
      ),
      Lead(
        id: '3',
        name: 'Amit Patel',
        phone: '+91 76543 21098',
        intent: LeadIntent.rent,
        budgetValue:
            50000, // Monthly rent maybe? Model assumes total value mostly.
        budgetLabel: '₹50k/mo',
        location: 'Indiranagar',
        propertyType: 'Villa',
        status: LeadStatus.cold,
        source: LeadSource.demo,
        createdTime: DateTime.now().subtract(const Duration(days: 1)),
      ),
      Lead(
        id: '4',
        name: 'Sneha Gupta',
        phone: '+91 99887 76655',
        intent: LeadIntent.buy,
        budgetValue: 6000000,
        budgetLabel: '₹60 Lakhs',
        location: 'Electronic City',
        propertyType: 'Plot',
        status: LeadStatus.hot,
        source: LeadSource.whatsapp,
        createdTime: DateTime.now().subtract(const Duration(hours: 5)),
      ),
      Lead(
        id: '5',
        name: 'Vikram Malhotra',
        phone: '+91 88990 01122',
        intent: LeadIntent.buy,
        budgetValue: 35000000,
        budgetLabel: '₹3.5 Cr',
        location: 'Sadashivnagar',
        propertyType: '4BHK Penthouse',
        status: LeadStatus.hot,
        source: LeadSource.whatsapp,
        createdTime: DateTime.now().subtract(const Duration(minutes: 45)),
      ),
    ];
    // Re-run qualification on mock data to be safe? Or trust manually set.
    // Let's trust manual set for variety in initial state, but new leads use logic.
    notifyListeners();
  }

  // --- API Methods ---

  /// Simulates an API call to create a lead from external source or frontend
  void createLead({
    required String name,
    required String phone,
    required LeadIntent intent,
    required double budgetValue,
    required String location,
    required String propertyType,
    LeadSource source = LeadSource.demo,
  }) {
    // 1. Qualify
    final status = _qualifyLead(intent, budgetValue);

    // 2. Formatting Budget Label (Simple approximation)
    String budgetLabel;
    if (budgetValue >= 10000000) {
      budgetLabel = '₹${(budgetValue / 10000000).toStringAsFixed(1)} Cr';
    } else if (budgetValue >= 100000) {
      budgetLabel = '₹${(budgetValue / 100000).toStringAsFixed(0)} Lakhs';
    } else {
      budgetLabel = '₹${budgetValue.toStringAsFixed(0)}';
    }

    final newLead = Lead(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      name: name,
      phone: phone,
      intent: intent,
      budgetValue: budgetValue,
      budgetLabel: budgetLabel,
      location: location,
      propertyType: propertyType,
      status: status,
      source: source,
      createdTime: DateTime.now(),
    );

    // 3. Save
    _leads.insert(0, newLead);
    notifyListeners();

    // 4. Notify
    if (status == LeadStatus.hot) {
      _triggerHotLeadNotification(newLead);
    }
  }

  void updateLead(Lead updatedLead) {
    final index = _leads.indexWhere((l) => l.id == updatedLead.id);
    if (index != -1) {
      _leads[index] = updatedLead;
      notifyListeners();
    }
  }

  // --- Notification Logic ---
  // Using a stream or callback could be better, but for this simple app,
  // we might just expose a "lastNotification" or use a GlobalKey<ScaffoldMessengerState> if we had access.
  // Since this is a Service, ideally it shouldn't know about UI.
  // We'll add a Stream for notifications.

  // ignore: close_sinks
  // final _notificationController = StreamController<String>.broadcast();
  // Stream<String> get notifications => _notificationController.stream;

  // Simplified: Since we are in the same process, we will just print to console
  // and let the UI poll or listener handle the data update.
  // But the requirement says "Trigger a notification event".
  // Let's add a robust callback system for the UI to subscribe to.

  Function(String message)? onHotLeadReceived;

  void _triggerHotLeadNotification(Lead lead) {
    final message =
        "🔥 HOT LEAD RECEIVED\nBudget: ${lead.budgetLabel}\nLocation: ${lead.location}\nPhone: ${lead.phone}";
    debugPrint(message);
    if (onHotLeadReceived != null) {
      onHotLeadReceived!(message);
    }
  }

  // Dashboard Stats
  int get totalLeads => _leads.length;
  int get hotLeads => _leads.where((l) => l.status == LeadStatus.hot).length;
  int get warmLeads => _leads.where((l) => l.status == LeadStatus.warm).length;
  int get coldLeads => _leads.where((l) => l.status == LeadStatus.cold).length;
}
