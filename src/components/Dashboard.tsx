import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiService, ComplaintMetrics, Complaint } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  LogOut, 
  Eye, 
  Calendar,
  User,
  MessageSquare,
  RefreshCw
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Dashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<ComplaintMetrics | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { logout } = useAuth();
  const { toast } = useToast();

  // Chart colors
  const COLORS = ['#10b981', '#f59e0b', '#ef4444'];
  
  // Mock historical data for line chart (last 7 days)
  const generateHistoricalData = () => {
    const data = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      data.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        seen: Math.floor(Math.random() * 20) + 10,
        unseen: Math.floor(Math.random() * 15) + 5,
        rectified: Math.floor(Math.random() * 25) + 15,
      });
    }
    return data;
  };

  const historicalData = generateHistoricalData();

  const loadData = async (showRefreshToast = false) => {
    try {
      const [metricsData, complaintsData] = await Promise.all([
        apiService.getComplaintMetrics(),
        apiService.getAllComplaints()
      ]);
      
      setMetrics(metricsData);
      setComplaints(complaintsData.complaints);
      
      if (showRefreshToast) {
        toast({
          title: "Data Refreshed",
          description: "Dashboard data has been updated successfully.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load dashboard data. Please try again.",
      });
    }
  };

  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true);
      await loadData();
      setIsLoading(false);
    };
    
    initializeData();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData(true);
    setIsRefreshing(false);
  };

  const markAsSeen = async (serial: number) => {
    try {
      await apiService.markComplaintAsSeen(serial);
      
      // Update local state
      setComplaints(prev => 
        prev.map(complaint => 
          complaint.Serial === serial 
            ? { ...complaint, seen_admin: true }
            : complaint
        )
      );
      
      // Update metrics
      if (metrics) {
        setMetrics(prev => prev ? {
          ...prev,
          unseen_complaints: prev.unseen_complaints - 1
        } : null);
      }
      
      toast({
        title: "Complaint Marked as Seen",
        description: `Complaint #${serial} has been marked as seen.`,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to mark complaint as seen. Please try again.",
      });
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'mess': return 'bg-warning text-warning-foreground';
      case 'hostel': return 'bg-primary text-primary-foreground';
      case 'academic': return 'bg-success text-success-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-dark flex items-center justify-center">
        <div className="text-center space-y-4">
          <RefreshCw className="w-8 h-8 text-primary animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-dark">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-sm text-muted-foreground">Complaint Management System</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="border-border hover:bg-muted"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={logout}
              className="hover:bg-destructive/90"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 space-y-8">
        {/* Charts Section */}
        {metrics && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-slide-up">
            {/* Pie Chart */}
            <Card className="card-gradient border-0 shadow-elevated">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-foreground">Complaint Status Distribution</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Current breakdown of complaint statuses
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Rectified', value: metrics.rectified_complaints },
                        { name: 'Unseen', value: metrics.unseen_complaints },
                        { name: 'Seen', value: metrics.total_complaints - metrics.rectified_complaints - metrics.unseen_complaints }
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {[
                        { name: 'Rectified', value: metrics.rectified_complaints },
                        { name: 'Unseen', value: metrics.unseen_complaints },
                        { name: 'Seen', value: metrics.total_complaints - metrics.rectified_complaints - metrics.unseen_complaints }
                      ].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => [value, 'Complaints']}
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        color: 'hsl(var(--foreground))'
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Line Chart */}
            <Card className="card-gradient border-0 shadow-elevated">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-foreground">Complaint Trends (Last 7 Days)</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Daily complaint status trends
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={historicalData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        color: 'hsl(var(--foreground))'
                      }}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="seen" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="unseen" 
                      stroke="#f59e0b" 
                      strokeWidth={2}
                      dot={{ fill: '#f59e0b', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="rectified" 
                      stroke="#ef4444" 
                      strokeWidth={2}
                      dot={{ fill: '#ef4444', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Metrics Cards */}
        {metrics && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-slide-up">
            <Card className="metric-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Complaints</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{metrics.total_complaints}</div>
                <p className="text-xs text-muted-foreground">All registered complaints</p>
              </CardContent>
            </Card>

            <Card className="metric-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Rectified</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-success" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-success">{metrics.rectified_complaints}</div>
                <p className="text-xs text-muted-foreground">Successfully resolved</p>
              </CardContent>
            </Card>

            <Card className="metric-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Unseen</CardTitle>
                <AlertCircle className="h-4 w-4 text-warning" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-warning">{metrics.unseen_complaints}</div>
                <p className="text-xs text-muted-foreground">Require attention</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Complaints List */}
        <Card className="card-gradient border-0 shadow-elevated animate-slide-up">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-foreground flex items-center">
              <MessageSquare className="w-5 h-5 mr-2" />
              All Complaints
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Manage and review student complaints
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {complaints.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground">No complaints found</p>
              </div>
            ) : (
              <div className="space-y-4 p-6">
                {complaints.map((complaint) => (
                  <Card key={complaint.Serial} className="border border-border bg-muted/30 hover:bg-muted/50 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="text-2xl font-bold text-primary">#{complaint.Serial}</div>
                          <Badge className={getCategoryColor(complaint.Category)}>
                            {complaint.Category}
                          </Badge>
                          {!complaint.seen_admin && (
                            <Badge variant="destructive" className="animate-pulse">
                              New
                            </Badge>
                          )}
                          {complaint.rectified_admin && (
                            <Badge className="bg-success text-success-foreground">
                              Rectified
                            </Badge>
                          )}
                        </div>
                        {!complaint.seen_admin && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => markAsSeen(complaint.Serial)}
                            className="border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            Mark as Seen
                          </Button>
                        )}
                      </div>

                      <div className="space-y-3">
                        <h3 className="text-lg font-semibold text-foreground">{complaint.Topic}</h3>
                        <p className="text-muted-foreground leading-relaxed">{complaint.Description}</p>
                        
                        <div className="flex items-center space-x-6 text-sm text-muted-foreground pt-2 border-t border-border">
                          <div className="flex items-center">
                            <User className="w-4 h-4 mr-1" />
                            Student ID: {complaint.StudentID}
                          </div>
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1" />
                            {formatDistanceToNow(new Date(complaint.created_at), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;