enum LeadStatus { hot, warm, cold }

enum LeadIntent { buy, rent }

enum LeadSource { whatsapp, demo }

class Lead {
  final String id;
  final String name;
  final String phone;
  final LeadIntent intent;
  final double budgetValue; // Numeric value for logic
  final String budgetLabel; // Display value (e.g., "1.5 Cr")
  final String location;
  final String propertyType;
  final LeadStatus status;
  final LeadSource source;
  final DateTime createdTime;
  final bool isContacted;

  Lead({
    required this.id,
    required this.name,
    required this.phone,
    required this.intent,
    required this.budgetValue,
    required this.budgetLabel,
    required this.location,
    required this.propertyType,
    required this.status,
    required this.source,
    required this.createdTime,
    this.isContacted = false,
  });

  Lead copyWith({
    String? id,
    String? name,
    String? phone,
    LeadIntent? intent,
    double? budgetValue,
    String? budgetLabel,
    String? location,
    String? propertyType,
    LeadStatus? status,
    LeadSource? source,
    DateTime? createdTime,
    bool? isContacted,
  }) {
    return Lead(
      id: id ?? this.id,
      name: name ?? this.name,
      phone: phone ?? this.phone,
      intent: intent ?? this.intent,
      budgetValue: budgetValue ?? this.budgetValue,
      budgetLabel: budgetLabel ?? this.budgetLabel,
      location: location ?? this.location,
      propertyType: propertyType ?? this.propertyType,
      status: status ?? this.status,
      source: source ?? this.source,
      createdTime: createdTime ?? this.createdTime,
      isContacted: isContacted ?? this.isContacted,
    );
  }
}
