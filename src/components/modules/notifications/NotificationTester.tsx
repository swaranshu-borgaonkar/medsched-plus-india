import React, { useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import NotificationTestService from '../../../services/notificationTestService';
import { Button } from '../../ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import {
  TestTube,
  Play,
  CheckCircle,
  XCircle,
  Clock,
  Zap,
  Trash2,
  Bell
} from 'lucide-react';

const NotificationTester: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);
  const [isCleaningUp, setIsCleaningUp] = useState(false);

  const runFullTestSuite = async () => {
    setIsRunning(true);
    setTestResults(null);
    
    try {
      const results = await NotificationTestService.runNotificationTests();
      setTestResults(results);
    } catch (error) {
      console.error('Test suite failed:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const testRealTimeNotifications = async () => {
    if (!profile?.user_id) {
      alert('Please log in to test real-time notifications');
      return;
    }

    await NotificationTestService.testRealTimeNotifications(profile.user_id);
  };

  const runPerformanceTest = async () => {
    if (!profile?.user_id) {
      alert('Please log in to run performance test');
      return;
    }

    await NotificationTestService.performanceTest(profile.user_id, 10);
  };

  const cleanupTestNotifications = async () => {
    setIsCleaningUp(true);
    try {
      await NotificationTestService.cleanupTestNotifications();
      alert('Test notifications cleaned up successfully!');
    } catch (error) {
      alert('Failed to cleanup test notifications');
    } finally {
      setIsCleaningUp(false);
    }
  };

  const getResultIcon = (success: boolean) => {
    return success ? (
      <CheckCircle className="w-4 h-4 text-green-500" />
    ) : (
      <XCircle className="w-4 h-4 text-red-500" />
    );
  };

  // Only show for admins
  if (profile?.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
          <CardContent className="p-6 text-center">
            <TestTube className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className={`text-lg font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Access Restricted
            </h3>
            <p className={`${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Notification testing is only available to administrators.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center">
          <TestTube className="w-8 h-8 text-blue-600 mr-3" />
          <div>
            <h1 className={`text-2xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Notification System Tester
            </h1>
            <p className={`mt-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Test and verify the notification system functionality
            </p>
          </div>
        </div>
      </div>

      {/* Test Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
          <CardContent className="p-6 text-center">
            <Play className="w-8 h-8 mx-auto mb-3 text-blue-600" />
            <h3 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Full Test Suite
            </h3>
            <p className={`text-sm mb-4 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Run comprehensive tests
            </p>
            <Button 
              onClick={runFullTestSuite}
              disabled={isRunning}
              className="w-full"
            >
              {isRunning ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                'Run Tests'
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
          <CardContent className="p-6 text-center">
            <Bell className="w-8 h-8 mx-auto mb-3 text-green-600" />
            <h3 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Real-time Test
            </h3>
            <p className={`text-sm mb-4 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Test live notifications
            </p>
            <Button 
              onClick={testRealTimeNotifications}
              variant="secondary"
              className="w-full"
            >
              Test Real-time
            </Button>
          </CardContent>
        </Card>

        <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
          <CardContent className="p-6 text-center">
            <Zap className="w-8 h-8 mx-auto mb-3 text-yellow-600" />
            <h3 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Performance
            </h3>
            <p className={`text-sm mb-4 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Test bulk creation
            </p>
            <Button 
              onClick={runPerformanceTest}
              variant="secondary"
              className="w-full"
            >
              Performance Test
            </Button>
          </CardContent>
        </Card>

        <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
          <CardContent className="p-6 text-center">
            <Trash2 className="w-8 h-8 mx-auto mb-3 text-red-600" />
            <h3 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Cleanup
            </h3>
            <p className={`text-sm mb-4 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Remove test data
            </p>
            <Button 
              onClick={cleanupTestNotifications}
              disabled={isCleaningUp}
              variant="destructive"
              className="w-full"
            >
              {isCleaningUp ? 'Cleaning...' : 'Cleanup'}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Test Results */}
      {testResults && (
        <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className={actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}>
                Test Results
              </CardTitle>
              <Badge 
                variant={testResults.success ? 'success' : 'error'}
                className="text-sm"
              >
                {testResults.success ? 'All Tests Passed' : 'Some Tests Failed'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {testResults.results.map((result: any, index: number) => (
                <div 
                  key={index} 
                  className={`flex items-center justify-between p-3 rounded-lg border ${
                    actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center">
                    {getResultIcon(result.success)}
                    <span className={`ml-3 font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {result.test}
                    </span>
                    {result.count !== undefined && (
                      <Badge variant="secondary" className="ml-2">
                        {result.count} items
                      </Badge>
                    )}
                  </div>
                  {result.error && (
                    <span className="text-sm text-red-500 ml-4 max-w-md truncate">
                      {result.error}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className={`mt-6 p-4 rounded-lg ${
              testResults.success 
                ? (actualTheme === 'dark' ? 'bg-green-900/20' : 'bg-green-50')
                : (actualTheme === 'dark' ? 'bg-red-900/20' : 'bg-red-50')
            }`}>
              <div className="flex items-center">
                {testResults.success ? (
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-500 mr-2" />
                )}
                <span className={`font-medium ${
                  testResults.success ? 'text-green-700' : 'text-red-700'
                }`}>
                  {testResults.success 
                    ? '🎉 All notification tests passed! The system is working correctly.'
                    : '⚠️ Some tests failed. Check the individual results above.'
                  }
                </span>
              </div>
              
              {testResults.success && (
                <div className={`mt-2 text-sm ${actualTheme === 'dark' ? 'text-green-300' : 'text-green-600'}`}>
                  💡 Try checking the NotificationCenter to see the test notifications in action!
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card className={`mt-8 ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <CardHeader>
          <CardTitle className={actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}>
            How to Use the Notification Tester
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 text-sm">
            <div>
              <h4 className={`font-semibold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                🧪 Full Test Suite
              </h4>
              <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                Runs comprehensive tests for all notification types: appointments, prescriptions, lab results, payments, insurance, and equipment.
              </p>
            </div>
            <div>
              <h4 className={`font-semibold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                🔔 Real-time Test
              </h4>
              <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                Sends a live notification to your account. Check the NotificationCenter to see if it appears immediately.
              </p>
            </div>
            <div>
              <h4 className={`font-semibold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                ⚡ Performance Test
              </h4>
              <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                Creates multiple notifications quickly to test system performance and reliability.
              </p>
            </div>
            <div>
              <h4 className={`font-semibold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                🧹 Cleanup
              </h4>
              <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                Removes all test notifications from the database to keep it clean.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationTester;