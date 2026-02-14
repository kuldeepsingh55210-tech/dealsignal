import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/lead.dart';
import '../data/user_service.dart';

class LeadDetailScreen extends StatefulWidget {
  final Lead lead;

  const LeadDetailScreen({super.key, required this.lead});

  @override
  State<LeadDetailScreen> createState() => _LeadDetailScreenState();
}

class _LeadDetailScreenState extends State<LeadDetailScreen> {
  late Lead _lead;
  final UserService _userService = UserService();

  @override
  void initState() {
    super.initState();
    _lead = widget.lead;
  }

  void _updateStatus(LeadStatus? newStatus) {
    if (newStatus != null) {
      final updatedLead = _lead.copyWith(status: newStatus);
      setState(() {
        _lead = updatedLead;
      });
      _userService.updateLead(updatedLead);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Status updated to ${newStatus.name.toUpperCase()}'),
        ),
      );
    }
  }

  void _markAsContacted() {
    final updatedLead = _lead.copyWith(isContacted: true);
    setState(() {
      _lead = updatedLead;
    });
    _userService.updateLead(updatedLead);
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(const SnackBar(content: Text('Marked as Contacted')));
  }

  Future<void> _openWhatsApp() async {
    // Clean phone number: remove spaces, dashes, etc.
    final cleanPhone = _lead.phone.replaceAll(RegExp(r'[^\d+]'), '');

    // Get welcome message
    final message = UserService().welcomeMessage;
    final encodedMessage = Uri.encodeComponent(message);

    final url = Uri.parse('https://wa.me/$cleanPhone?text=$encodedMessage');

    try {
      if (!await launchUrl(url, mode: LaunchMode.externalApplication)) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Could not launch WhatsApp for ${_lead.phone}'),
              backgroundColor: Colors.red,
            ),
          );
        }
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error launching WhatsApp: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          _lead.name,
          style: GoogleFonts.poppins(fontWeight: FontWeight.w600),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildStatusCard(),
            const SizedBox(height: 24),
            _buildInfoCard(),
            const SizedBox(height: 32),
            _buildActionButtons(),
          ],
        ),
      ),
    );
  }

  Widget _buildStatusCard() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: _getStatusColor(_lead.status).withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.flag,
                color: _getStatusColor(_lead.status),
                size: 32,
              ),
            ),
            const SizedBox(width: 20),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Current Status',
                    style: TextStyle(color: Colors.grey[600], fontSize: 14),
                  ),
                  DropdownButton<LeadStatus>(
                    value: _lead.status,
                    isExpanded: true,
                    underline: Container(),
                    style: GoogleFonts.poppins(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: Colors.black87,
                    ),
                    items: LeadStatus.values.map((status) {
                      return DropdownMenuItem(
                        value: status,
                        child: Text(
                          status.name.toUpperCase(),
                          style: TextStyle(
                            color: _getStatusColor(status),
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      );
                    }).toList(),
                    onChanged: _updateStatus,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoCard() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            _buildInfoRow(Icons.phone, 'Phone', _lead.phone),
            const Divider(height: 32),
            _buildInfoRow(Icons.currency_rupee, 'Budget', _lead.budgetLabel),
            const Divider(height: 32),
            _buildInfoRow(
              Icons.shopping_bag,
              'Intent',
              _lead.intent.name.toUpperCase(),
            ),
            const Divider(height: 32),
            _buildInfoRow(
              Icons.source,
              'Source',
              _lead.source.name.toUpperCase(),
            ),
            const Divider(height: 32),
            _buildInfoRow(Icons.location_on, 'Location', _lead.location),
            const Divider(height: 32),
            _buildInfoRow(Icons.home, 'Property Type', _lead.propertyType),
            const Divider(height: 32),
            _buildInfoRow(
              Icons.access_time,
              'Created At',
              DateFormat('MMM d, yyyy h:mm a').format(_lead.createdTime),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(IconData icon, String label, String value) {
    return Row(
      children: [
        Icon(icon, color: Colors.grey[500], size: 20),
        const SizedBox(width: 16),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: TextStyle(color: Colors.grey[600], fontSize: 12),
              ),
              Text(
                value,
                style: GoogleFonts.poppins(fontSize: 16, color: Colors.black87),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildActionButtons() {
    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          height: 50,
          child: ElevatedButton.icon(
            onPressed: _openWhatsApp,
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.green,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(8),
              ),
            ),
            icon: const Icon(Icons.chat),
            label: const Text(
              'Open WhatsApp Chat',
              style: TextStyle(fontSize: 16),
            ),
          ),
        ),
        const SizedBox(height: 16),
        SizedBox(
          width: double.infinity,
          height: 50,
          child: OutlinedButton.icon(
            onPressed: _markAsContacted,
            style: OutlinedButton.styleFrom(
              foregroundColor: _lead.isContacted
                  ? Colors.grey
                  : Theme.of(context).primaryColor,
              side: BorderSide(
                color: _lead.isContacted
                    ? Colors.grey
                    : Theme.of(context).primaryColor,
              ),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(8),
              ),
            ),
            icon: Icon(Icons.check_circle_outline),
            label: Text(
              _lead.isContacted ? 'Contacted' : 'Mark as Contacted',
              style: const TextStyle(fontSize: 16),
            ),
          ),
        ),
      ],
    );
  }
}
