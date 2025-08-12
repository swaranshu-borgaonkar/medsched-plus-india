import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase, handleSupabaseError } from '../../../lib/supabase';
import { Button, Badge, Card, CardHeader, CardTitle, CardContent, Input } from '../../ui';
import { ResponsiveContainer, ResponsiveGrid } from '../../ui';
import { InlineSpinner } from '../../common';
import { formatDistanceToNow } from 'date-fns';
import {
  HelpCircle,
  MessageCircle,
  Phone,
  Mail,
  Book,
  FileText,
  Video,
  Users,
  Send,
  Search,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Download,
  Star,
  Clock,
  CheckCircle,
  AlertCircle,
  Info,
  Lightbulb,
  Shield,
  Settings,
  Zap,
  Heart,
  Globe,
  Headphones
} from 'lucide-react';

interface SupportTicket {
  id: string;
  user_id: string;
  subject: string;
  description: string;
  category: 'technical' | 'billing' | 'medical' | 'account' | 'general';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assigned_to?: string;
  resolution_notes?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
}

interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
  tags: string[];
  helpful_count: number;
  views: number;
}

interface Resource {
  id: string;
  title: string;
  description: string;
  type: 'guide' | 'video' | 'document' | 'tutorial';
  url?: string;
  file_url?: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  duration?: string;
  views: number;
  rating: number;
}

const HelpSupport: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('faq');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);
  const [newTicket, setNewTicket] = useState({
    subject: '',
    description: '',
    category: 'general' as SupportTicket['category'],
    priority: 'medium' as SupportTicket['priority']
  });
  const [loading, setLoading] = useState(false);

  const {
    data: supportTickets,
    loading: ticketsLoading,
    refetch: refetchTickets
  } = useRealTimeData('support_tickets', { user_id: profile?.user_id });

  // Sample FAQ data
  const faqs: FAQ[] = [
    {
      id: '1',
      question: 'How do I book an appointment?',
      answer: 'To book an appointment, go to the Appointments section, click "New Appointment", select your preferred doctor, date, and time. You can book both online and offline consultations.',
      category: 'appointments',
      tags: ['booking', 'appointment', 'doctor'],
      helpful_count: 45,
      views: 234
    },
    {
      id: '2',
      question: 'How do I access my medical records?',
      answer: 'Your medical records are available in the "Medical Records" section. You can view your complete medical history, test reports, prescriptions, and download them as needed.',
      category: 'medical',
      tags: ['records', 'history', 'download'],
      helpful_count: 38,
      views: 189
    },
    {
      id: '3',
      question: 'What is ABHA ID and how do I get one?',
      answer: 'ABHA (Ayushman Bharat Health Account) ID is a unique 14-digit health identifier. You can create one through our platform in Profile Settings or visit the official ABHA website.',
      category: 'abha',
      tags: ['abha', 'health id', 'government'],
      helpful_count: 52,
      views: 301
    },
    {
      id: '4',
      question: 'How do I make payments for consultations?',
      answer: 'We accept multiple payment methods including UPI, Credit/Debit cards, Net Banking, and Digital Wallets. All payments are secure and encrypted.',
      category: 'billing',
      tags: ['payment', 'billing', 'upi'],
      helpful_count: 29,
      views: 167
    },
    {
      id: '5',
      question: 'Can I share my medical records with family members?',
      answer: 'Yes, you can add family members in the "Family" section and share specific medical records with them based on your privacy preferences.',
      category: 'privacy',
      tags: ['family', 'sharing', 'privacy'],
      helpful_count: 33,
      views: 145
    },
    {
      id: '6',
      question: 'How do I order medicines from pharmacy?',
      answer: 'Go to Pharmacy section, select your prescription, choose a nearby pharmacy, add medicines to cart, and place your order. You can opt for pickup or delivery.',
      category: 'pharmacy',
      tags: ['medicine', 'pharmacy', 'prescription'],
      helpful_count: 41,
      views: 278
    }
  ];

  // Sample resources
  const resources: Resource[] = [
    {
      id: '1',
      title: 'Getting Started with MedHub+',
      description: 'Complete guide to using all features of MedHub+ healthcare platform',
      type: 'guide',
      url: '#',
      category: 'getting-started',
      difficulty: 'beginner',
      duration: '10 min read',
      views: 1250,
      rating: 4.8
    },
    {
      id: '2',
      title: 'How to Book Telemedicine Consultation',
      description: 'Step-by-step video tutorial for online consultations',
      type: 'video',
      url: '#',
      category: 'telemedicine',
      difficulty: 'beginner',
      duration: '5 min watch',
      views: 890,
      rating: 4.6
    },
    {
      id: '3',
      title: 'Understanding Your Lab Reports',
      description: 'Comprehensive guide to interpreting medical test results',
      type: 'document',
      file_url: '#',
      category: 'medical',
      difficulty: 'intermediate',
      duration: '15 min read',
      views: 567,
      rating: 4.9
    },
    {
      id: '4',
      title: 'Privacy & Security Best Practices',
      description: 'Learn how to keep your health data secure and private',
      type: 'tutorial',
      url: '#',
      category: 'security',
      difficulty: 'intermediate',
      duration: '8 min read',
      views: 432,
      rating: 4.7
    }
  ];

  const categories = [
    { id: 'all', name: 'All Categories', icon: HelpCircle },
    { id: 'appointments', name: 'Appointments', icon: Clock },
    { id: 'medical', name: 'Medical Records', icon: FileText },
    { id: 'billing', name: 'Billing & Payments', icon: Settings },
    { id: 'pharmacy', name: 'Pharmacy', icon: Heart },
    { id: 'abha', name: 'ABHA Integration', icon: Shield },
    { id: 'privacy', name: 'Privacy & Security', icon: Shield },
    { id: 'technical', name: 'Technical Support', icon: Settings }
  ];

  const filteredFAQs = faqs.filter(faq => {
    const matchesSearch = faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         faq.answer.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         faq.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const filteredResources = resources.filter(resource => {
    const matchesSearch = resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         resource.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || resource.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const createSupportTicket = async () => {
    if (!newTicket.subject.trim() || !newTicket.description.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      const ticketData = {
        user_id: profile?.user_id,
        subject: newTicket.subject,
        description: newTicket.description,
        category: newTicket.category,
        priority: newTicket.priority,
        status: 'open',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('support_tickets')
        .insert([ticketData]);

      if (error) throw error;

      setNewTicket({
        subject: '',
        description: '',
        category: 'general',
        priority: 'medium'
      });
      refetchTickets();
      alert('Support ticket created successfully!');
    } catch (error) {
      console.error('Error creating support ticket:', error);
      alert(handleSupabaseError(error as Error));
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      open: 'bg-blue-100 text-blue-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800'
    };

    return (
      <Badge className={`${variants[status as keyof typeof variants]} text-xs font-medium px-2 py-1`}>
        {status.replace('_', ' ').toUpperCase()}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const variants = {
      urgent: 'bg-red-100 text-red-800',
      high: 'bg-orange-100 text-orange-800',
      medium: 'bg-blue-100 text-blue-800',
      low: 'bg-gray-100 text-gray-800'
    };

    return (
      <Badge className={`${variants[priority as keyof typeof variants]} text-xs font-medium px-2 py-1`}>
        {priority.toUpperCase()}
      </Badge>
    );
  };

  const getResourceIcon = (type: string) => {
    const iconClass = "w-5 h-5";
    switch (type) {
      case 'guide': return <Book className={iconClass} />;
      case 'video': return <Video className={iconClass} />;
      case 'document': return <FileText className={iconClass} />;
      case 'tutorial': return <Lightbulb className={iconClass} />;
      default: return <Info className={iconClass} />;
    }
  };

  const tabs = [
    { id: 'faq', name: 'FAQ', icon: HelpCircle },
    { id: 'tickets', name: 'Support Tickets', icon: MessageCircle },
    { id: 'resources', name: 'Resources', icon: Book },
    { id: 'contact', name: 'Contact Us', icon: Phone }
  ];

  return (
    <ResponsiveContainer>
      <div className="mb-8">
        <h1 className={`text-3xl font-bold flex items-center ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          <HelpCircle className="w-8 h-8 mr-3 text-blue-600" />
          Help & Support
        </h1>
        <p className="text-gray-600 mt-2">Get help, find answers, and contact our support team</p>
      </div>

      {/* Quick Stats */}
      <ResponsiveGrid cols={{ default: 2, md: 4 }} className="mb-8">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-blue-600">{faqs.length}</div>
              <div className="text-sm text-gray-600">FAQ Articles</div>
            </div>
            <HelpCircle className="w-8 h-8 text-blue-500" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-green-600">{resources.length}</div>
              <div className="text-sm text-gray-600">Resources</div>
            </div>
            <Book className="w-8 h-8 text-green-500" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-purple-600">{supportTickets.length}</div>
              <div className="text-sm text-gray-600">Your Tickets</div>
            </div>
            <MessageCircle className="w-8 h-8 text-purple-500" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-orange-600">24/7</div>
              <div className="text-sm text-gray-600">Support Available</div>
            </div>
            <Headphones className="w-8 h-8 text-orange-500" />
          </div>
        </Card>
      </ResponsiveGrid>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
              }`}
            >
              <Icon className="w-4 h-4 mr-2" />
              {tab.name}
            </button>
          );
        })}
      </div>

      {/* Search and Filters */}
      {(activeTab === 'faq' || activeTab === 'resources') && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Category:</span>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`px-3 py-1 text-xs rounded-full transition-colors ${
                      selectedCategory === category.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Content based on active tab */}
      {activeTab === 'faq' && (
        <div className="space-y-4">
          {filteredFAQs.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <HelpCircle className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No FAQs Found</h3>
                <p className="text-gray-600">Try adjusting your search terms or category filter.</p>
              </CardContent>
            </Card>
          ) : (
            filteredFAQs.map((faq) => (
              <Card key={faq.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-0">
                  <button
                    onClick={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
                    className="w-full p-6 text-left hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-gray-900 pr-4">
                        {faq.question}
                      </h3>
                      {expandedFAQ === faq.id ? (
                        <ChevronDown className="w-5 h-5 text-gray-500 flex-shrink-0" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-gray-500 flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                      <span>{faq.views} views</span>
                      <span>{faq.helpful_count} found helpful</span>
                      <Badge className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5">
                        {faq.category}
                      </Badge>
                    </div>
                  </button>
                  
                  {expandedFAQ === faq.id && (
                    <div className="px-6 pb-6 border-t border-gray-100">
                      <p className="text-gray-700 mt-4 mb-4">{faq.answer}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap gap-1">
                          {faq.tags.map((tag, index) => (
                            <Badge key={index} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button size="sm" variant="outline">
                            <Star className="w-3 h-3 mr-1" />
                            Helpful
                          </Button>
                          <Button size="sm" variant="outline">
                            <ExternalLink className="w-3 h-3 mr-1" />
                            Share
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Create New Ticket */}
          <Card>
            <CardHeader>
              <CardTitle>Create Support Ticket</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject *
                </label>
                <Input
                  value={newTicket.subject}
                  onChange={(e) => setNewTicket({...newTicket, subject: e.target.value})}
                  placeholder="Brief description of your issue"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    value={newTicket.category}
                    onChange={(e) => setNewTicket({...newTicket, category: e.target.value as any})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="general">General</option>
                    <option value="technical">Technical</option>
                    <option value="billing">Billing</option>
                    <option value="medical">Medical</option>
                    <option value="account">Account</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priority
                  </label>
                  <select
                    value={newTicket.priority}
                    onChange={(e) => setNewTicket({...newTicket, priority: e.target.value as any})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  value={newTicket.description}
                  onChange={(e) => setNewTicket({...newTicket, description: e.target.value})}
                  placeholder="Detailed description of your issue..."
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <Button
                onClick={createSupportTicket}
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <>
                    <InlineSpinner size="sm" className="mr-2" />
                    Creating Ticket...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Create Ticket
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Your Tickets */}
          <Card>
            <CardHeader>
              <CardTitle>Your Support Tickets</CardTitle>
            </CardHeader>
            <CardContent>
              {ticketsLoading ? (
                <InlineSpinner text="Loading tickets..." />
              ) : supportTickets.length === 0 ? (
                <div className="text-center py-8">
                  <MessageCircle className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No Support Tickets</h3>
                  <p className="text-gray-600">You haven't created any support tickets yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {supportTickets.map((ticket: SupportTicket) => (
                    <div key={ticket.id} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-gray-900">{ticket.subject}</h4>
                        <div className="flex space-x-2">
                          {getPriorityBadge(ticket.priority)}
                          {getStatusBadge(ticket.status)}
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{ticket.description}</p>
                      <div className="flex justify-between items-center text-xs text-gray-500">
                        <span className="capitalize">{ticket.category}</span>
                        <span>{formatDistanceToNow(new Date(ticket.created_at), { addSuffix: true })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'resources' && (
        <ResponsiveGrid cols={{ default: 1, md: 2, lg: 3 }}>
          {filteredResources.map((resource) => (
            <Card key={resource.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    {getResourceIcon(resource.type)}
                    <div>
                      <h3 className="font-semibold text-gray-900">{resource.title}</h3>
                      <p className="text-sm text-gray-600 capitalize">{resource.type}</p>
                    </div>
                  </div>
                  <Badge className={`${
                    resource.difficulty === 'beginner' ? 'bg-green-100 text-green-800' :
                    resource.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  } text-xs px-2 py-1`}>
                    {resource.difficulty}
                  </Badge>
                </div>

                <p className="text-gray-600 mb-4">{resource.description}</p>

                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <span>{resource.duration}</span>
                  <div className="flex items-center space-x-2">
                    <Star className="w-4 h-4 text-yellow-400 fill-current" />
                    <span>{resource.rating}</span>
                    <span>({resource.views} views)</span>
                  </div>
                </div>

                <div className="flex space-x-2">
                  <Button size="sm" className="flex-1">
                    <ExternalLink className="w-3 h-3 mr-1" />
                    View
                  </Button>
                  {resource.file_url && (
                    <Button size="sm" variant="outline">
                      <Download className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </ResponsiveGrid>
      )}

      {activeTab === 'contact' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Phone className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Phone Support</h4>
                  <p className="text-gray-600">+91 80 4567 8900</p>
                  <p className="text-sm text-gray-500">Available 24/7</p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Mail className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Email Support</h4>
                  <p className="text-gray-600">support@medhubplus.com</p>
                  <p className="text-sm text-gray-500">Response within 24 hours</p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <MessageCircle className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Live Chat</h4>
                  <p className="text-gray-600">Real-time assistance</p>
                  <p className="text-sm text-gray-500">Available 9 AM - 9 PM IST</p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Globe className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Knowledge Base</h4>
                  <p className="text-gray-600">help.medhubplus.com</p>
                  <p className="text-sm text-gray-500">Self-service resources</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Emergency Contacts */}
          <Card>
            <CardHeader>
              <CardTitle>Emergency & Quick Access</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <h4 className="font-medium text-red-900 mb-2 flex items-center">
                  <AlertCircle className="w-5 h-5 mr-2" />
                  Medical Emergency
                </h4>
                <p className="text-red-700 mb-3">For immediate medical assistance</p>
                <Button className="w-full bg-red-600 hover:bg-red-700">
                  <Phone className="w-4 h-4 mr-2" />
                  Call Emergency: 102
                </Button>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-2 flex items-center">
                  <Users className="w-5 h-5 mr-2" />
                  Technical Emergency
                </h4>
                <p className="text-blue-700 mb-3">System issues or urgent technical problems</p>
                <Button variant="outline" className="w-full">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Start Live Chat
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" size="sm">
                  <Download className="w-3 h-3 mr-1" />
                  User Manual
                </Button>
                <Button variant="outline" size="sm">
                  <Video className="w-3 h-3 mr-1" />
                  Video Tutorials
                </Button>
                <Button variant="outline" size="sm">
                  <FileText className="w-3 h-3 mr-1" />
                  System Status
                </Button>
                <Button variant="outline" size="sm">
                  <Settings className="w-3 h-3 mr-1" />
                  Account Help
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </ResponsiveContainer>
  );
};

export default HelpSupport;