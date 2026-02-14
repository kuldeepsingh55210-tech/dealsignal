import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../data/user_service.dart';
import '../models/lead.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  final UserService _userService = UserService();

  @override
  @override
  void initState() {
    super.initState();
    _userService.addListener(_onUserDataChanged);
    _userService.onHotLeadReceived = _onHotLead;
  }

  @override
  void dispose() {
    _userService.removeListener(_onUserDataChanged);
    super.dispose();
  }

  void _onUserDataChanged() {
    setState(() {});
  }

  void _onHotLead(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: Colors.red,
        behavior: SnackBarBehavior.floating,
        duration: const Duration(seconds: 5),
      ),
    );
  }

  Color _getStatusColor(LeadStatus status) {
    switch (status) {
      case LeadStatus.hot:
        return Colors.red;
      case LeadStatus.warm:
        return Colors.orange;
      case LeadStatus.cold:
        return Colors.grey;
    }
  }

  void _addTestLead() {
    // Demo Mode: Randomly generate a lead to test logic
    final random = DateTime.now().second;
    final isBuy = random % 2 == 0;
    final budget = isBuy
        ? (random * 1000000.0) + 3000000
        : 25000.0 + (random * 1000);

    final names = [
      'Rohan Mehta',
      'Sanya Kapoor',
      'Vikram Singh',
      'Anjali Rao',
      'Arjun Reddy',
      'Neha Sharma',
      'Kabir Das',
      'Pooja Iyer',
      'Aryan Gupta',
      'Meera Nair',
      'Ishaan Verma',
      'Riya Malhotra',
    ];
    final randomName = names[random % names.length];

    _userService.createLead(
      name: randomName,
      phone: '+91 9${(random % 9) + 1}887 766$random',
      intent: isBuy ? LeadIntent.buy : LeadIntent.rent,
      budgetValue: budget,
      location: 'HSR Layout Sector ${random % 7 + 1}',
      propertyType: isBuy ? '3BHK' : 'Villa',
      source: LeadSource.demo,
    );

    // Notification is handled by Service callback now, but for simple demo feedback:
    // We can rely on the service callback we will hook up in initState
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          'Dashboard',
          style: GoogleFonts.poppins(fontWeight: FontWeight.w600),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.settings),
            onPressed: () {
              Navigator.pushNamed(context, '/settings');
            },
          ),
          const SizedBox(width: 8),
          Padding(
            padding: const EdgeInsets.only(right: 16.0),
            child: ElevatedButton.icon(
              onPressed: _addTestLead,
              icon: const Icon(Icons.add, size: 18),
              label: const Text('Add Test Lead'),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: Theme.of(context).primaryColor,
                elevation: 0,
              ),
            ),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildStatCards(),
            const SizedBox(height: 24),
            Text(
              'Recent Leads',
              style: GoogleFonts.poppins(
                fontSize: 20,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 16),
            _buildLeadsTable(),
          ],
        ),
      ),
    );
  }

  Widget _buildStatCards() {
    return LayoutBuilder(
      builder: (context, constraints) {
        // Responsive grid
        int crossAxisCount = constraints.maxWidth > 800 ? 4 : 2;
        return GridView.count(
          crossAxisCount: crossAxisCount,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          childAspectRatio: 2.0,
          crossAxisSpacing: 16,
          mainAxisSpacing: 16,
          children: [
            _StatCard(
              title: 'Total Today',
              value: _userService.totalLeads.toString(),
              icon: Icons.people,
              color: Colors.blue,
            ),
            _StatCard(
              title: 'HOT Leads',
              value: _userService.hotLeads.toString(),
              icon: Icons.whatshot,
              color: Colors.red,
            ),
            _StatCard(
              title: 'WARM Leads',
              value: _userService.warmLeads.toString(),
              icon: Icons.wb_sunny,
              color: Colors.orange,
            ),
            _StatCard(
              title: 'COLD Leads',
              value: _userService.coldLeads.toString(),
              icon: Icons.ac_unit,
              color: Colors.grey,
            ),
          ],
        );
      },
    );
  }

  Widget _buildLeadsTable() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      child: SizedBox(
        width: double.infinity,
        // Vertical scroll for table if needed, though SingleChildScrollView parent handles body
        child: Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.grey[200]),
          child: DataTable(
            showCheckboxColumn: false,
            headingRowColor: WidgetStateProperty.all(Colors.grey[50]),
            columns: const [
              DataColumn(label: Text('Name')),
              DataColumn(label: Text('Phone')),
              DataColumn(label: Text('Budget')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Time')),
            ],
            rows: _userService.leads.map((lead) {
              return DataRow(
                onSelectChanged: (_) {
                  Navigator.pushNamed(context, '/lead_detail', arguments: lead);
                },
                cells: [
                  DataCell(
                    Text(
                      lead.name,
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
                  ),
                  DataCell(Text(lead.phone)),
                  DataCell(Text(lead.budgetLabel)),
                  DataCell(
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: _getStatusColor(
                          lead.status,
                        ).withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: _getStatusColor(
                            lead.status,
                          ).withValues(alpha: 0.5),
                        ),
                      ),
                      child: Text(
                        lead.status.name.toUpperCase(),
                        style: TextStyle(
                          color: _getStatusColor(lead.status),
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),
                  DataCell(
                    Text(
                      DateFormat('hh:mm a').format(lead.createdTime),
                      style: TextStyle(color: Colors.grey[600]),
                    ),
                  ),
                ],
              );
            }).toList(),
          ),
        ),
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final String title;
  final String value;
  final IconData icon;
  final Color color;

  const _StatCard({
    required this.title,
    required this.value,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(icon, color: color, size: 28),
            ),
            const SizedBox(width: 16),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  value,
                  style: GoogleFonts.poppins(
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                ),
                Text(
                  title,
                  style: GoogleFonts.poppins(
                    fontSize: 12,
                    color: Colors.grey[600],
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
