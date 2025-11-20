"use client";

import { 
  Box, 
  VStack, 
  HStack,
  SimpleGrid,
  Flex,
  Spinner
} from "@chakra-ui/react";
import { Typography, Card, AlertBar, IconWrapper } from "@/lib/mukuruImports";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import AdminSidebar from "../../components/AdminSidebar";
import PortalHeader from "../../components/PortalHeader";
import { useSidebar } from "../../contexts/SidebarContext";
import { 
  FiFileText, 
  FiClock, 
  FiAlertTriangle, 
  FiCheckCircle, 
  FiXCircle,
  FiFile,
  FiTrendingUp,
  FiBarChart,
  FiZap
} from "react-icons/fi";
import { EntityTypeChart, ApplicationTrendsChart, ChartLegend, StatusPieChart } from "../../components/Charts";
import dashboardApi, { DashboardStats, EntityTypeDistribution, DailyTrend } from "../../lib/dashboardApi";

export default function AdminDashboard() {
  const { data: session, status } = useSession();
  const { condensed } = useSidebar();
  
  // Debug session in development
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && session) {
      console.log('[Dashboard] Session:', {
        hasSession: !!session,
        hasUser: !!session.user,
        userName: session.user?.name,
        userEmail: session.user?.email,
        userId: session.user?.id,
        status,
      });
    }
  }, [session, status]);
  
  // Get user's name from session - prioritize name, fallback to email
  const userName = session?.user?.name || session?.user?.email || "Admin";
  // Extract first name - if email, get part before @ and split by dot, otherwise get first word
  let firstName = "admin";
  if (userName.includes("@")) {
    // Email format: extract part before @, then get first part before dot
    const emailPart = userName.split("@")[0];
    firstName = emailPart.split(".")[0]?.toLowerCase() || emailPart.toLowerCase();
  } else {
    // Name format: get first word
    firstName = userName.split(" ")[0]?.toLowerCase() || "admin";
  }
  
  // State for dashboard data
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    totalApplications: 0,
    pendingReview: 0,
    riskReview: 0,
    completed: 0,
    incomplete: 0,
    declined: 0,
    avgProcessingTime: 0,
    successRate: 0
  });
  
  const [entityTypeData, setEntityTypeData] = useState<EntityTypeDistribution[]>([]);
  const [trendsData, setTrendsData] = useState<DailyTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fullDashboard, setFullDashboard] = useState<any>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch all dashboard data in parallel with better error handling
      const [statsResult, entityTypesResult, trendsResult, fullDataResult] = await Promise.allSettled([
        dashboardApi.getDashboardStats(),
        dashboardApi.getEntityTypeDistribution(),
        dashboardApi.getApplicationTrends(7),
        dashboardApi.getDashboard()
      ]);
      
      // Handle stats
      if (statsResult.status === 'fulfilled') {
        setDashboardStats(statsResult.value);
      } else {
        console.error('Failed to load dashboard stats:', statsResult.reason);
        setError(statsResult.reason?.message || 'Failed to load dashboard statistics');
      }
      
      // Handle entity types
      if (entityTypesResult.status === 'fulfilled') {
        setEntityTypeData(entityTypesResult.value);
      } else {
        console.error('Failed to load entity types:', entityTypesResult.reason);
        // Don't set error for this, just log it
      }
      
      // Handle trends
      if (trendsResult.status === 'fulfilled') {
        setTrendsData(trendsResult.value);
      } else {
        console.error('Failed to load trends:', trendsResult.reason);
        // Don't set error for this, just log it
      }
      
      // Handle full dashboard data
      if (fullDataResult.status === 'fulfilled') {
        setFullDashboard(fullDataResult.value);
      } else {
        console.error('Failed to load full dashboard:', fullDataResult.reason);
        // Don't set error for this, just log it
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data. Please ensure the backend services are running.');
    } finally {
      setLoading(false);
    }
  };

  // Prepare pie chart data
  const pieChartData = [
    { name: 'Pending Review', value: dashboardStats.pendingReview, color: '#3182ce' },
    { name: 'Completed', value: dashboardStats.completed, color: '#38a169' },
    { name: 'Incomplete', value: dashboardStats.incomplete, color: '#dd6b20' },
    { name: 'Risk Review', value: dashboardStats.riskReview, color: '#e53e3e' },
    { name: 'Declined', value: dashboardStats.declined, color: '#718096' }
  ].filter(item => item.value > 0);

  // Don't render until session is loaded to prevent hydration mismatch
  if (status === 'loading') {
    return (
      <Flex minH="100vh" bg="gray.50">
        <AdminSidebar />
        <PortalHeader />
        <Box flex="1" ml={condensed ? "72px" : "280px"} mt="90px" display="flex" alignItems="center" justifyContent="center" transition="margin-left 0.3s ease">
          <VStack gap="4">
            <Spinner size="xl" color="orange.500" />
            <Typography color="gray.600">Loading session...</Typography>
          </VStack>
        </Box>
      </Flex>
    );
  }

  if (loading) {
    return (
      <Flex minH="100vh" bg="gray.50">
        <AdminSidebar />
        <PortalHeader />
        <Box flex="1" ml={condensed ? "72px" : "280px"} mt="90px" display="flex" alignItems="center" justifyContent="center" transition="margin-left 0.3s ease">
          <VStack gap="4">
            <Spinner size="xl" color="orange.500" />
            <Typography color="gray.600">Loading dashboard...</Typography>
          </VStack>
        </Box>
      </Flex>
    );
  }

  return (
    <Flex minH="100vh" bg="gray.50">
      <AdminSidebar />
      <PortalHeader />

      {/* Main Content */}
      <Box 
        flex="1" 
        ml={condensed ? "72px" : "280px"}
        mt="90px"
        minH="calc(100vh - 90px)"
        width={condensed ? "calc(100% - 72px)" : "calc(100% - 280px)"}
        bg="gray.50"
        overflowX="hidden"
        transition="margin-left 0.3s ease, width 0.3s ease"
      >
        <Box width="full" px="6" py="8">
          <VStack gap="8" align="stretch" width="full">
            {/* Error Message */}
            {error && (
              <AlertBar
                status="error"
                title="API request failed"
                description={error}
              />
            )}
            
            {/* Welcome Section - matching screenshot exactly */}
            <Box mb="6">
              <VStack align="start" gap="2">
                <Typography fontSize="3xl" fontWeight="bold" color="#111827">
                  Hello {firstName}
                </Typography>
                <Typography fontSize="md" color="#374151">
                  Here you'll find everything you need to manage your services, teams and partners
                </Typography>
              </VStack>
            </Box>

            {/* Key Metrics Cards */}
            <Box width="full">
              <SimpleGrid columns={{ base: 1, sm: 2, md: 3, lg: 4, xl: 6 }} gap="4" width="full" mb="6">
                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        Total Applications
                      </Typography>
                      <IconWrapper>
                        <FiFileText size={18} color="#9CA3AF" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="3xl" fontWeight="bold" color="gray.900">
                      {dashboardStats.totalApplications.toLocaleString()}
                    </Typography>
                  </VStack>
                </Card>

                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        Pending Review
                      </Typography>
                      <IconWrapper>
                        <FiClock size={18} color="#3182CE" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="3xl" fontWeight="bold" color="blue.600">
                      {dashboardStats.pendingReview.toLocaleString()}
                    </Typography>
                  </VStack>
                </Card>

                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        Risk Review
                      </Typography>
                      <IconWrapper>
                        <FiAlertTriangle size={18} color="#DD6B20" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="3xl" fontWeight="bold" color="orange.600">
                      {dashboardStats.riskReview.toLocaleString()}
                    </Typography>
                  </VStack>
                </Card>

                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        Completed
                      </Typography>
                      <IconWrapper>
                        <FiCheckCircle size={18} color="#38A169" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="3xl" fontWeight="bold" color="green.600">
                      {dashboardStats.completed.toLocaleString()}
                    </Typography>
                  </VStack>
                </Card>

                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        Incomplete
                      </Typography>
                      <IconWrapper>
                        <FiFile size={18} color="#DD6B20" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="3xl" fontWeight="bold" color="orange.600">
                      {dashboardStats.incomplete.toLocaleString()}
                    </Typography>
                  </VStack>
                </Card>

                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        Declined
                      </Typography>
                      <IconWrapper>
                        <FiXCircle size={18} color="#E53E3E" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="3xl" fontWeight="bold" color="red.600">
                      {dashboardStats.declined.toLocaleString()}
                    </Typography>
                  </VStack>
                </Card>
              </SimpleGrid>
            </Box>

            {/* Additional Statistics Cards */}
            <Box width="full">
              <SimpleGrid columns={{ base: 1, sm: 2, md: 2, lg: 4 }} gap="4" width="full">
                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        Avg Processing Time
                      </Typography>
                      <IconWrapper>
                        <FiClock size={18} color="#9CA3AF" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="2xl" fontWeight="bold" color="gray.900">
                      {dashboardStats.avgProcessingTime > 0 
                        ? `${dashboardStats.avgProcessingTime.toFixed(1)} days`
                        : 'N/A'}
                    </Typography>
                    {fullDashboard?.performance?.averageCompletionTimeHours && (
                      <Typography fontSize="xs" color="gray.500">
                        {Math.round(fullDashboard.performance.averageCompletionTimeHours)} hours
                      </Typography>
                    )}
                  </VStack>
                </Card>

                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        Success Rate
                      </Typography>
                      <IconWrapper>
                        <FiTrendingUp size={18} color="#38A169" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="2xl" fontWeight="bold" color="green.600">
                      {dashboardStats.successRate > 0 
                        ? `${(dashboardStats.successRate * 100).toFixed(1)}%`
                        : '0%'}
                    </Typography>
                    {fullDashboard?.performance?.completionRate && (
                      <Typography fontSize="xs" color="gray.500">
                        Completion Rate: {(fullDashboard.performance.completionRate * 100).toFixed(1)}%
                      </Typography>
                    )}
                  </VStack>
                </Card>

                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        New This Month
                      </Typography>
                      <IconWrapper>
                        <FiZap size={18} color="#3182CE" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="2xl" fontWeight="bold" color="blue.600">
                      {fullDashboard?.cases?.newCasesThisMonth?.toLocaleString() || '0'}
                    </Typography>
                    {fullDashboard?.cases?.newCasesGrowthPercentage !== undefined && (
                      <HStack gap="1">
                        <FiTrendingUp size={14} color={fullDashboard.cases.newCasesGrowthPercentage >= 0 ? "#38A169" : "#E53E3E"} />
                        <Typography fontSize="xs" color={fullDashboard.cases.newCasesGrowthPercentage >= 0 ? "green.600" : "red.600"}>
                          {fullDashboard.cases.newCasesGrowthPercentage >= 0 ? '+' : ''}{fullDashboard.cases.newCasesGrowthPercentage.toFixed(1)}% vs last month
                        </Typography>
                      </HStack>
                    )}
                  </VStack>
                </Card>

                <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                  <VStack align="start" gap="3" width="full" p="6">
                    <HStack gap="2" align="center" width="full" justify="space-between">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                        Approval Rate
                      </Typography>
                      <IconWrapper>
                        <FiBarChart size={18} color="#38A169" />
                      </IconWrapper>
                    </HStack>
                    <Typography fontSize="2xl" fontWeight="bold" color="green.600">
                      {fullDashboard?.performance?.approvalRate 
                        ? `${(fullDashboard.performance.approvalRate * 100).toFixed(1)}%`
                        : dashboardStats.totalApplications > 0
                        ? `${((dashboardStats.completed / dashboardStats.totalApplications) * 100).toFixed(1)}%`
                        : '0%'}
                    </Typography>
                    {fullDashboard?.performance?.rejectionRate && (
                      <Typography fontSize="xs" color="gray.500">
                        Rejection: {(fullDashboard.performance.rejectionRate * 100).toFixed(1)}%
                      </Typography>
                    )}
                  </VStack>
                </Card>
              </SimpleGrid>
            </Box>

            {/* Charts Section */}
            <SimpleGrid columns={{ base: 1, lg: 2 }} gap="6" width="full">
              {/* Application Status Distribution */}
              <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                <VStack align="start" gap="6" width="full" p="6">
                  <VStack align="start" gap="1" width="full">
                    <Typography fontSize="lg" fontWeight="semibold" color="gray.900">
                      Application Status Distribution
                    </Typography>
                    <Typography fontSize="sm" color="gray.600">
                      Current status breakdown of all applications
                    </Typography>
                  </VStack>
                  
                  {pieChartData.length > 0 ? (
                    <Box width="100%" height="320px" style={{ minWidth: '300px', minHeight: '320px' }}>
                      <StatusPieChart data={pieChartData} />
                    </Box>
                  ) : (
                    <Box width="100%" height="320px" display="flex" alignItems="center" justifyContent="center" bg="gray.50" borderRadius="md">
                      <VStack gap="2">
                        <IconWrapper>
                          <FiFileText size={32} color="#9CA3AF" />
                        </IconWrapper>
                        <Typography color="gray.500" fontSize="sm">No application status data available</Typography>
                      </VStack>
                    </Box>
                  )}
                </VStack>
              </Card>

              {/* Applications by Entity Type */}
              <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
                <VStack align="start" gap="6" width="full" p="6">
                  <VStack align="start" gap="1" width="full">
                    <Typography fontSize="lg" fontWeight="semibold" color="gray.900">
                      Applications by Entity Type
                    </Typography>
                    <Typography fontSize="sm" color="gray.600">
                      Distribution across business types
                    </Typography>
                  </VStack>
                  
                  {entityTypeData.length > 0 ? (
                    <Box width="100%" height="320px" style={{ minWidth: '300px', minHeight: '320px' }}>
                      <EntityTypeChart data={entityTypeData} height={320} />
                    </Box>
                  ) : (
                    <Box width="100%" height="320px" display="flex" alignItems="center" justifyContent="center" bg="gray.50" borderRadius="md">
                      <VStack gap="2">
                        <IconWrapper>
                          <FiBarChart size={32} color="#9CA3AF" />
                        </IconWrapper>
                        <Typography color="gray.500" fontSize="sm">No entity type data available</Typography>
                      </VStack>
                    </Box>
                  )}
                </VStack>
              </Card>
            </SimpleGrid>

            {/* Application Trend */}
            <Card width="full" bg="white" style={{ width: '100%', height: 'auto' }}>
              <VStack align="start" gap="6" width="full" p="6">
                <VStack align="start" gap="1" width="full">
                  <Typography fontSize="lg" fontWeight="semibold" color="gray.900">
                    Application Trend
                  </Typography>
                  <Typography fontSize="sm" color="gray.600">
                    New applications over the last 7 days
                  </Typography>
                </VStack>
                
                {trendsData.length > 0 ? (
                  <Box width="100%" height="300px" style={{ minWidth: '300px', minHeight: '300px' }}>
                    <ApplicationTrendsChart data={trendsData} />
                    <Box mt="4">
                      <ChartLegend items={[
                        { name: "Applications", color: "#dd6b20" },
                        { name: "Completed", color: "#38a169" }
                      ]} />
                    </Box>
                  </Box>
                ) : (
                  <Box width="100%" height="300px" display="flex" alignItems="center" justifyContent="center" bg="gray.50" borderRadius="md">
                    <VStack gap="2">
                      <IconWrapper>
                        <FiTrendingUp size={32} color="#9CA3AF" />
                      </IconWrapper>
                      <Typography color="gray.500" fontSize="sm">No trend data available</Typography>
                    </VStack>
                  </Box>
                )}
              </VStack>
            </Card>
          </VStack>
        </Box>
      </Box>
    </Flex>
  );
}
