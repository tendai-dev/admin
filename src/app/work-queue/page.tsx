"use client";

import { 
  Box, 
  VStack, 
  HStack,
  SimpleGrid,
  Flex,
  Spinner,
  Container,
  Textarea,
  Field,
  Menu,
  IconButton,
  Icon
} from "@chakra-ui/react";
import { 
  Typography, 
  Card, 
  Button, 
  Search, 
  AlertBar, 
  Tag,
  DataTable,
  IconWrapper,
  TabsRoot,
  TabsList,
  TabsTrigger,
  TabsIndicator,
  TabsContent,
  Input,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Checkbox
} from "@/lib/mukuruImports";
import type { ColumnConfig } from "@mukuru/mukuru-react-components";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import AdminSidebar from "../../components/AdminSidebar";
import PortalHeader from "../../components/PortalHeader";
import { useSidebar } from "../../contexts/SidebarContext";
import { 
  FiEye, 
  FiFile, 
  FiMoreVertical,
  FiUser,
  FiPlay,
  FiCheck,
  FiX,
  FiMessageSquare,
  FiClock,
  FiRefreshCw,
  FiUserCheck,
  FiAlertTriangle,
  FiTrendingUp,
  FiCheckCircle,
  FiXCircle,
  FiClock as FiClockIcon,
  FiAlertCircle,
  FiDownload
} from "react-icons/fi";
import Link from "next/link";
import { useSession } from "next-auth/react";
import workQueueApi, { Application, mapWorkItemToApplication } from "../../lib/workQueueApi";

type ViewType = 'all' | 'my-items' | 'pending-approvals';
type StatusFilter = 'ALL' | 'SUBMITTED' | 'IN PROGRESS' | 'RISK REVIEW' | 'COMPLETE' | 'DECLINED';

export default function WorkQueuePage() {
  const { data: session } = useSession();
  const { condensed } = useSidebar();
  const [viewType, setViewType] = useState<ViewType>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchTerm, setSearchTerm] = useState("");
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    submitted: 0,
    inProgress: 0,
    riskReview: 0,
    complete: 0,
    declined: 0,
  });

  // Modal states
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [assignToSelf, setAssignToSelf] = useState(true);
  const [assignToUserId, setAssignToUserId] = useState("");
  const [assignToUserName, setAssignToUserName] = useState("");
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [actionType, setActionType] = useState<'start-review' | 'approve' | 'decline' | 'complete' | null>(null);
  const [actionNotes, setActionNotes] = useState("");
  const [declineReason, setDeclineReason] = useState("");
  const [commentsModalOpen, setCommentsModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    field: string;
    direction: "asc" | "desc";
  } | null>(null);

  // Toast notifications - using AlertBar for now (can be enhanced later)
  const [toast, setToast] = useState<{ title: string; description: string; type: 'success' | 'error' | 'warning' | 'info' } | null>(null);
  
  const showToast = (title: string, description: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', duration: number = 5000) => {
    setToast({ title, description, type });
    setTimeout(() => setToast(null), duration);
  };

  // Get current user info - memoize to prevent recreation on every render
  const currentUser = useMemo(() => ({
    id: session?.user?.email || '',
    name: session?.user?.name || 'Admin',
    email: session?.user?.email || ''
  }), [session?.user?.email, session?.user?.name]);

  const loadApplications = useCallback(async (search?: string, status?: StatusFilter, view?: ViewType) => {
    try {
      setLoading(true);
      setError(null);
      
      let result;
      if (view === 'my-items') {
        // Try to get my items from backend
        result = await workQueueApi.getMyWorkItems(1, 1000);
        
        console.log('[Work Queue] My Items result:', {
          count: result.data.length,
          total: result.total,
          items: result.data.map(app => ({
            id: app.id,
            workItemNumber: app.workItemNumber,
            assignedTo: app.assignedTo,
            assignedToName: app.assignedToName,
            status: app.status
          }))
        });
        
        // If no items found, try fallback: get all items and filter by name/email
        if (result.data.length === 0) {
          console.log('[Work Queue] No items from getMyWorkItems, trying fallback filter by name/email');
          const allResult = await workQueueApi.getWorkItems({ pageSize: 1000 });
          
          // Filter by current user's name or email
          const filtered = allResult.data.filter(app => {
            const matchesId = app.assignedTo === currentUser.id || 
                             app.assignedTo === currentUser.email ||
                             app.assignedTo?.toLowerCase() === currentUser.email?.toLowerCase();
            const matchesName = app.assignedToName === currentUser.name ||
                               app.assignedToName?.toLowerCase() === currentUser.name?.toLowerCase();
            
            console.log('[Work Queue] Checking item:', {
              appId: app.id,
              assignedTo: app.assignedTo,
              assignedToName: app.assignedToName,
              currentUserId: currentUser.id,
              currentUserName: currentUser.name,
              currentUserEmail: currentUser.email,
              matchesId,
              matchesName
            });
            
            return matchesId || matchesName;
          });
          
          console.log('[Work Queue] Fallback filter found:', filtered.length, 'items');
          result = { data: filtered, total: filtered.length };
        }
      } else if (view === 'pending-approvals') {
        const pendingResult = await workQueueApi.getPendingApprovals(1, 1000);
        // Convert WorkItemDto[] to Application[]
        setApplications(pendingResult.data.map(mapWorkItemToApplication));
        return; // Early return since we've set the applications
      } else {
        result = await workQueueApi.getWorkItems({
          searchTerm: search || undefined,
          status: status && status !== 'ALL' ? status : undefined,
          pageSize: 1000,
        });
      }
      
      setApplications(result.data);
      
      // Calculate stats from all items (not filtered)
      const allResult = await workQueueApi.getWorkItems({ pageSize: 1000 });
      setStats({
        total: allResult.total,
        submitted: allResult.data.filter(app => app.status === 'SUBMITTED').length,
        inProgress: allResult.data.filter(app => app.status === 'IN PROGRESS').length,
        riskReview: allResult.data.filter(app => app.status === 'RISK REVIEW').length,
        complete: allResult.data.filter(app => app.status === 'COMPLETE').length,
        declined: allResult.data.filter(app => app.status === 'DECLINED').length,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load work queue items';
      console.error('Error loading applications:', err);
      setError(errorMessage);
      setToast({ title: 'Error loading work queue', description: errorMessage, type: 'error' });
      setTimeout(() => setToast(null), 5000);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  // Handler for search changes - Search component handles debouncing internally (500ms)
  const handleSearchChange = useCallback((query: string) => {
    setSearchTerm(query);
    // Search component already debounces, so we can call loadApplications directly
    // The query will be empty string if cleared, which is fine
    loadApplications(query, statusFilter, viewType);
  }, [statusFilter, viewType, loadApplications]);

  // Use a ref to track if this is the initial load
  const isInitialLoad = useRef(true);
  
  // Effect to handle initial load and filter/view changes (non-debounced)
  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      loadApplications(searchTerm, statusFilter, viewType);
      return;
    }

    // For filter and view changes, reload immediately (no debounce needed)
    // Search changes are handled by handleSearchChange callback
    loadApplications(searchTerm, statusFilter, viewType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewType, statusFilter]); // Removed searchTerm from dependencies - handled by handleSearchChange

  const handleExport = async () => {
    try {
      const blob = await workQueueApi.exportWorkItems({
        searchTerm: searchTerm || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `work-queue-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      showToast('Export successful', 'Work queue data has been exported to CSV', 'success', 3000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to export work queue';
      showToast('Export failed', errorMessage, 'error', 5000);
    }
  };

  const openAssignModal = (app: Application) => {
    setSelectedApp(app);
    setAssignToSelf(true);
    setAssignToUserId("");
    setAssignToUserName("");
    setAssignModalOpen(true);
  };

  const handleAssign = async () => {
    console.log('[WorkQueue] handleAssign called', { selectedApp, assignToSelf });
    
    if (!selectedApp) {
      console.error('[WorkQueue] No selected app');
      showToast('Assignment failed', 'No work item selected', 'error', 3000);
      return;
    }
    
    // Prevent assignment of completed or declined work items
    // Check both frontend status and backend status for reliability
    const isCompleted = selectedApp.status === 'COMPLETE' || 
                       selectedApp.status === 'DECLINED' ||
                       selectedApp.backendStatus === 'Completed' ||
                       selectedApp.backendStatus === 'Declined' ||
                       selectedApp.backendStatus === 'Cancelled';
    
    if (isCompleted) {
      showToast('Assignment not allowed', 'Cannot assign a work item that is already completed or declined.', 'error', 5000);
      setAssignModalOpen(false);
      return;
    }
    
    try {
      console.log('[WorkQueue] Starting assignment process');
      // For "assign to self", we need to get the user ID from the JWT token (sub claim)
      // This matches what the backend uses for "My Items" queries
      let userId: string;
      let userName: string;
      
      if (assignToSelf) {
        // Get the JWT token's "sub" claim from the session
        // The backend uses this for "My Items" queries, so we need to match it
        try {
          const sessionResponse = await fetch('/api/auth/session');
          const sessionData = await sessionResponse.json();
          
          // Try to decode the JWT token to get the "sub" claim
          // If we can't get it, fall back to email-based GUID (for backwards compatibility)
          if (sessionData?.accessToken) {
            try {
              // Decode JWT token (base64url decode the payload)
              const tokenParts = sessionData.accessToken.split('.');
              if (tokenParts.length === 3) {
                const payload = JSON.parse(atob(tokenParts[1].replace(/-/g, '+').replace(/_/g, '/')));
                if (payload.sub) {
                  userId = payload.sub;
                  userName = currentUser.name;
                } else {
                  // Fallback to email-based GUID
                  userId = currentUser.id;
                  userName = currentUser.name;
                }
              } else {
                userId = currentUser.id;
                userName = currentUser.name;
              }
            } catch {
              // If JWT decode fails, use email-based GUID
              userId = currentUser.id;
              userName = currentUser.name;
            }
          } else {
            userId = currentUser.id;
            userName = currentUser.name;
          }
        } catch {
          // If session fetch fails, use email-based GUID
          userId = currentUser.id;
          userName = currentUser.name;
        }
      } else {
        userId = assignToUserId;
        userName = assignToUserName;
      }
      
      if (!userId || !userName) {
        showToast('Assignment failed', 'Please select an assignee', 'error', 3000);
        return;
      }

      // Use workItemId (GUID) for API calls
      const workItemId = selectedApp.workItemId || selectedApp.id;
      console.log('[WorkQueue] Calling assignWorkItem API', { 
        workItemId, 
        userId, 
        userName,
        selectedAppWorkItemId: selectedApp.workItemId,
        selectedAppId: selectedApp.id,
        isWorkItemIdGuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(workItemId)
      });
      
      // Validate that workItemId is a GUID
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(workItemId)) {
        throw new Error(`Invalid work item ID format: ${workItemId}. Expected a GUID.`);
      }
      
      await workQueueApi.assignWorkItem(workItemId, userId, userName);
      
      console.log('[WorkQueue] Assignment API call successful');
      
      showToast('Assignment successful', `Work item assigned to ${userName}`, 'success', 3000);

      // If assigning to self, offer to start review
      if (assignToSelf) {
        const startReview = window.confirm(
          `You've assigned this application to yourself. Would you like to start reviewing it now?`
        );
        if (startReview) {
          await handleStartReview(selectedApp.id);
        }
      }

      setAssignModalOpen(false);
      loadApplications(searchTerm, statusFilter, viewType);
    } catch (err) {
      console.error('[WorkQueue] Assignment error:', err);
      let errorMessage = err instanceof Error ? err.message : 'Failed to assign work item';
      
      // Provide user-friendly error messages
      if (errorMessage.includes('Cannot assign completed work item') || 
          errorMessage.includes('completed work item')) {
        errorMessage = 'Cannot assign a work item that is already completed.';
      } else if (errorMessage.includes('Cannot assign declined work item') || 
                 errorMessage.includes('declined work item')) {
        errorMessage = 'Cannot assign a work item that has been declined.';
      }
      
      showToast('Assignment failed', errorMessage, 'error', 5000);
    }
  };

  const handleUnassign = async (appId: string) => {
    try {
      // Find the application to get the actual workItemId (GUID)
      const app = applications.find(a => a.id === appId || a.workItemId === appId);
      const workItemId = app?.workItemId || appId; // Use workItemId if available, fallback to appId
      await workQueueApi.unassignWorkItem(workItemId);
      showToast('Unassigned successfully', 'Work item has been unassigned', 'success', 3000);
      loadApplications(searchTerm, statusFilter, viewType);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to unassign work item';
      showToast('Unassign failed', errorMessage, 'error', 5000);
    }
  };

  const handleStartReview = async (appId: string) => {
    try {
      // Find the application to get the actual workItemId (GUID)
      const app = applications.find(a => a.id === appId || a.workItemId === appId);
      const workItemId = app?.workItemId || appId; // Use workItemId if available, fallback to appId
      
      // Check if review is already started (status is InProgress)
      // Backend only allows start-review when status is "Assigned"
      const isAlreadyInProgress = app?.backendStatus === 'InProgress' || 
                                   app?.status === 'IN PROGRESS';
      
      // Only call start-review API if status is "Assigned"
      // If already "InProgress", just navigate to review page
      if (app?.backendStatus === 'Assigned') {
        // Start the review - this will change status from "Assigned" to "InProgress"
        await workQueueApi.startReview(workItemId);
        
        showToast('Review started', 'Redirecting to review page...', 'success', 2000);
      } else if (isAlreadyInProgress) {
        // Already in progress, just navigate (don't call API)
        showToast('Opening review', 'Redirecting to review page...', 'info', 1500);
      } else {
        // Status is neither Assigned nor InProgress - show error
        showToast('Cannot start review', `Work item must be in "Assigned" status to start review. Current status: ${app?.backendStatus || app?.status}`, 'error', 5000);
        return; // Don't navigate
      }
      
      // Navigate to review page after a short delay
      setTimeout(() => {
        window.location.href = `/review/${workItemId}`;
      }, 500);
    } catch (err: any) {
      // Extract error message from API response
      let errorMessage = 'Failed to start review';
      if (err instanceof Error) {
        errorMessage = err.message;
        // Try to extract more details from error response
        try {
          const errorData = JSON.parse(err.message);
          if (errorData.error) {
            errorMessage = errorData.error;
          } else if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch {
          // Not JSON, use the message as is
        }
      }
      
      console.error('[WorkQueue] Error starting review:', err);
      showToast('Failed to start review', errorMessage, 'error', 5000);
    }
  };

  const openActionModal = (app: Application, type: 'start-review' | 'approve' | 'decline' | 'complete') => {
    setSelectedApp(app);
    setActionType(type);
    setActionNotes("");
    setDeclineReason("");
    setActionModalOpen(true);
  };

  const handleAction = async () => {
    if (!selectedApp || !actionType) return;

    try {
      // Use workItemId (GUID) for API calls
      const workItemId = selectedApp.workItemId || selectedApp.id;
      
      switch (actionType) {
        case 'start-review':
          await workQueueApi.startReview(workItemId);
          break;
        case 'approve':
          await workQueueApi.approveWorkItem(workItemId, actionNotes);
          break;
        case 'decline':
          if (!declineReason.trim()) {
            showToast('Decline failed', 'Please provide a reason for declining', 'error', 3000);
            return;
          }
          await workQueueApi.declineWorkItem(workItemId, declineReason);
          break;
        case 'complete':
          await workQueueApi.completeWorkItem(workItemId, actionNotes);
          break;
      }

      showToast('Action successful', `${actionType.replace('-', ' ')} completed successfully`, 'success', 3000);

      setActionModalOpen(false);
      loadApplications(searchTerm, statusFilter, viewType);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : `Failed to ${actionType}`;
      showToast('Action failed', errorMessage, 'error', 5000);
    }
  };

  const handleSubmitForApproval = async (appId: string, notes?: string) => {
    try {
      // Find the application to get the actual workItemId (GUID)
      const app = applications.find(a => a.id === appId || a.workItemId === appId);
      const workItemId = app?.workItemId || appId; // Use workItemId if available, fallback to appId
      await workQueueApi.submitForApproval(workItemId, notes);
      showToast('Submitted for approval', 'Work item has been submitted for approval', 'success', 3000);
      loadApplications(searchTerm, statusFilter, viewType);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to submit for approval';
      showToast('Submission failed', errorMessage, 'error', 5000);
    }
  };

  const handleMarkForRefresh = async (appId: string) => {
    try {
      // Find the application to get the actual workItemId (GUID)
      const app = applications.find(a => a.id === appId || a.workItemId === appId);
      const workItemId = app?.workItemId || appId; // Use workItemId if available, fallback to appId
      await workQueueApi.markForRefresh(workItemId);
      showToast('Marked for refresh', 'Work item has been marked for refresh', 'success', 3000);
      loadApplications(searchTerm, statusFilter, viewType);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to mark for refresh';
      showToast('Failed', errorMessage, 'error', 5000);
    }
  };

  const loadComments = async (appId: string) => {
    try {
      // Find the application to get the actual workItemId (GUID)
      const app = applications.find(a => a.id === appId || a.workItemId === appId);
      const workItemId = app?.workItemId || appId; // Use workItemId if available, fallback to appId
      const commentsData = await workQueueApi.getWorkItemComments(workItemId);
      setComments(commentsData);
    } catch (err) {
      console.error('Error loading comments:', err);
      setComments([]);
    }
  };

  const loadHistory = async (appId: string) => {
    try {
      // Find the application to get the actual workItemId (GUID)
      const app = applications.find(a => a.id === appId || a.workItemId === appId);
      const workItemId = app?.workItemId || appId; // Use workItemId if available, fallback to appId
      const historyData = await workQueueApi.getWorkItemHistory(workItemId);
      setHistory(historyData);
    } catch (err) {
      console.error('Error loading history:', err);
      setHistory([]);
    }
  };

  const handleAddComment = async () => {
    if (!selectedApp || !newComment.trim()) return;

    try {
      // Use workItemId (GUID) for API calls
      const workItemId = selectedApp.workItemId || selectedApp.id;
      await workQueueApi.addComment(workItemId, newComment);
      showToast('Comment added', 'Your comment has been added', 'success', 3000);
      setNewComment("");
      loadComments(workItemId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add comment';
      showToast('Failed to add comment', errorMessage, 'error', 5000);
    }
  };

  const openCommentsModal = async (app: Application) => {
    setSelectedApp(app);
    setCommentsModalOpen(true);
    await loadComments(app.id);
  };

  const openHistoryModal = async (app: Application) => {
    setSelectedApp(app);
    setHistoryModalOpen(true);
    await loadHistory(app.id);
  };

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'SUBMITTED': return 'blue.500';
      case 'IN PROGRESS': return 'orange.500';
      case 'RISK REVIEW': return 'red.500';
      case 'COMPLETE': return 'green.500';
      case 'INCOMPLETE': return 'purple.500';
      case 'DECLINED': return 'red.500';
      default: return 'gray.500';
    }
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority?.toLowerCase()) {
      case 'low': return 'green';
      case 'medium': return 'yellow';
      case 'high': return 'orange';
      case 'urgent': return 'red';
      default: return 'gray';
    }
  };

  const getRiskColor = (riskLevel?: string) => {
    switch (riskLevel?.toLowerCase()) {
      case 'low': return 'green';
      case 'medium': return 'yellow';
      case 'high': return 'orange';
      case 'critical': return 'red';
      default: return 'gray';
    }
  };

  const filteredApplications = applications;

  // Async mode fetchData function for DataTable
  // Use useCallback to memoize and include viewType and statusFilter in dependencies
  const fetchData = useCallback(async (params: Record<string, string | string[] | null>) => {
    const search = params.search as string || '';
    const statusParam = params.status as string | string[] | null;
    const status = Array.isArray(statusParam) ? statusParam[0] : statusParam;
    
    // Use statusFilter from state if not provided in params, or if statusFilter is set
    const effectiveStatus = status || (statusFilter !== 'ALL' ? statusFilter : undefined);
    
    let result;
    if (viewType === 'my-items') {
      result = await workQueueApi.getMyWorkItems(1, 1000);
      if (result.data.length === 0) {
        const allResult = await workQueueApi.getWorkItems({ pageSize: 1000 });
        const filtered = allResult.data.filter(app => {
          const matchesId = app.assignedTo === currentUser.id || 
                           app.assignedTo === currentUser.email ||
                           app.assignedTo?.toLowerCase() === currentUser.email?.toLowerCase();
          const matchesName = app.assignedToName === currentUser.name ||
                             app.assignedToName?.toLowerCase() === currentUser.name?.toLowerCase();
          return matchesId || matchesName;
        });
        result = { data: filtered, total: filtered.length };
      }
    } else if (viewType === 'pending-approvals') {
      const pendingResult = await workQueueApi.getPendingApprovals(1, 1000);
      return pendingResult.data.map(mapWorkItemToApplication) as unknown as Record<string, unknown>[];
    } else {
      result = await workQueueApi.getWorkItems({
        searchTerm: search || undefined,
        status: effectiveStatus,
        pageSize: 1000,
      });
    }
    
    // Calculate stats from all items
    const allResult = await workQueueApi.getWorkItems({ pageSize: 1000 });
    setStats({
      total: allResult.total,
      submitted: allResult.data.filter(app => app.status === 'SUBMITTED').length,
      inProgress: allResult.data.filter(app => app.status === 'IN PROGRESS').length,
      riskReview: allResult.data.filter(app => app.status === 'RISK REVIEW').length,
      complete: allResult.data.filter(app => app.status === 'COMPLETE').length,
      declined: allResult.data.filter(app => app.status === 'DECLINED').length,
    });
    
    return result.data as unknown as Record<string, unknown>[];
  }, [viewType, statusFilter, currentUser]);

  const handleSortChange = (field: string, direction: "asc" | "desc") => {
    setSortConfig({ field, direction });
  };

  if (loading && applications.length === 0 && !error) {
    return (
      <Flex minH="100vh" bg="gray.50">
        <AdminSidebar />
        <PortalHeader />
        <Box flex="1" ml={condensed ? "72px" : "280px"} mt="90px" display="flex" alignItems="center" justifyContent="center" transition="margin-left 0.3s ease">
          <VStack gap="4">
            <Spinner size="xl" color="orange.500" />
            <Typography color="gray.600" fontSize="md">Loading work queue items...</Typography>
          </VStack>
        </Box>
      </Flex>
    );
  }

  // Prepare DataTable columns
  const columns: ColumnConfig<Application>[] = [
    {
      field: 'workItemNumber',
      header: 'Work Item #',
      sortable: true,
      minWidth: '120px',
      render: (value, row) => (
        <Typography fontSize="sm" fontWeight="semibold" color="gray.900">
          {row.workItemNumber || row.id.substring(0, 8)}
        </Typography>
      )
    },
    {
      field: 'legalName',
      header: 'Applicant Name',
      sortable: true,
      minWidth: '200px',
      render: (value) => (
        <Typography fontSize="sm" color="gray.800" fontWeight="medium">
          {value as string || 'N/A'}
        </Typography>
      )
    },
    {
      field: 'entityType',
      header: 'Entity Type',
      sortable: true,
      minWidth: '150px',
      render: (value) => (
        <Typography fontSize="sm" color="gray.700">
          {value as string || 'N/A'}
        </Typography>
      )
    },
    {
      field: 'country',
      header: 'Country',
      sortable: true,
      minWidth: '120px',
      render: (value) => (
        <Typography fontSize="sm" color="gray.700">
          {value as string || 'N/A'}
        </Typography>
      )
    },
    {
      field: 'status',
      header: 'Status',
      sortable: true,
      minWidth: '130px',
      render: (value) => {
        const status = value as string;
        const statusVariantMap: Record<string, "success" | "inactive" | "info" | "warning"> = {
          'SUBMITTED': 'info',
          'IN PROGRESS': 'warning',
          'RISK REVIEW': 'warning',
          'COMPLETE': 'success',
          'DECLINED': 'inactive',
        };
        const variant = statusVariantMap[status] || 'info';
        return (
          <Tag variant={variant} size="lg" appearance="transparent">
            {status}
          </Tag>
        );
      }
    },
    {
      field: 'assignedToName',
      header: 'Assigned To',
      sortable: true,
      minWidth: '150px',
      render: (value, row) => {
        const assignedTo = (value as string) || row.assignedTo || "Unassigned";
        const isAssigned = assignedTo !== "Unassigned";
        return (
          <HStack gap="2">
            <Box
              w="6"
              h="6"
              borderRadius="full"
              bg={isAssigned ? "orange.200" : "gray.200"}
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <IconWrapper>
                <FiUser size={12} color={isAssigned ? "#DD6B20" : "#9CA3AF"} />
              </IconWrapper>
            </Box>
            <Typography 
              fontSize="sm" 
              color={isAssigned ? "gray.800" : "gray.500"} 
              fontWeight={isAssigned ? "medium" : "normal"}
              fontStyle={!isAssigned ? "italic" : "normal"}
            >
              {assignedTo}
            </Typography>
          </HStack>
        );
      }
    },
        {
          field: 'priority',
          header: 'Priority',
          sortable: true,
          minWidth: '100px',
          render: (value) => {
            if (!value) return <Typography fontSize="sm" color="gray.500">-</Typography>;
            const priority = (value as string).toLowerCase();
            const priorityVariantMap: Record<string, "success" | "inactive" | "info" | "warning"> = {
              'low': 'success',
              'medium': 'info',
              'high': 'warning',
              'urgent': 'warning',
            };
            const variant = priorityVariantMap[priority] || 'info';
            return (
              <Tag variant={variant} size="lg" appearance="transparent">
                {value as string}
              </Tag>
            );
          }
        },
        {
          field: 'riskLevel',
          header: 'Risk',
          sortable: true,
          minWidth: '100px',
          render: (value) => {
            if (!value) return <Typography fontSize="sm" color="gray.500">-</Typography>;
            const risk = (value as string).toLowerCase();
            const riskVariantMap: Record<string, "success" | "inactive" | "info" | "warning"> = {
              'low': 'success',
              'medium': 'info',
              'high': 'warning',
              'critical': 'warning',
            };
            const variant = riskVariantMap[risk] || 'info';
            return (
              <Tag variant={variant} size="lg" appearance="transparent">
                {value as string}
              </Tag>
            );
          }
        },
    {
      field: 'dueDate',
      header: 'Due Date',
      sortable: true,
      minWidth: '120px',
      render: (value, row) => {
        if (!value) return <Typography fontSize="sm" color="gray.500">-</Typography>;
        const dueDate = new Date(value as string);
        const isOverdue = row.isOverdue;
        return (
          <VStack align="start" gap="1">
            <Typography fontSize="sm" color={isOverdue ? "red.600" : "gray.800"} fontWeight={isOverdue ? "semibold" : "medium"}>
              {dueDate.toLocaleDateString()}
            </Typography>
            {isOverdue && (
              <Tag variant="warning" size="md" appearance="transparent">Overdue</Tag>
            )}
          </VStack>
        );
      }
    },
    {
      field: 'id',
      header: 'Actions',
      sortable: false,
      minWidth: '150px',
      render: (_: unknown, row: Application) => (
        <HStack gap="2">
          <Link href={row.applicationId ? `/applications/${row.applicationId}` : `/applications/${row.id}`}>
            <IconButton size="sm" variant="outline" aria-label="View">
              <IconWrapper>
                <FiEye size={16} />
              </IconWrapper>
            </IconButton>
          </Link>
          {row.assignedTo && 
           (row.assignedTo === currentUser.id || row.assignedToName === currentUser.name) &&
           (row.backendStatus === 'Assigned' || row.backendStatus === 'InProgress') &&
           row.status !== 'COMPLETE' && 
           row.status !== 'DECLINED' && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => handleStartReview(row.id)}
              borderRadius="md"
            >
              <HStack gap="1">
                <IconWrapper>
                  <FiPlay size={14} />
                </IconWrapper>
                <Typography fontSize="xs">Review</Typography>
              </HStack>
            </Button>
          )}
          <Menu.Root positioning={{ placement: "bottom-end" }}>
            <Menu.Trigger asChild>
              <IconButton size="sm" variant="outline" aria-label="More actions">
                <IconWrapper>
                  <FiMoreVertical size={16} />
                </IconWrapper>
              </IconButton>
            </Menu.Trigger>
            <Menu.Positioner>
              <Menu.Content>
                {!row.assignedTo && 
                 row.status !== 'COMPLETE' && 
                 row.status !== 'DECLINED' &&
                 row.backendStatus !== 'Completed' &&
                 row.backendStatus !== 'Declined' &&
                 row.backendStatus !== 'Cancelled' && (
                  <Menu.Item value="assign" onSelect={() => openAssignModal(row)}>
                    <IconWrapper><FiUser size={14} /></IconWrapper>
                    Assign
                  </Menu.Item>
                )}
                {row.assignedTo && row.assignedTo !== currentUser.id && (
                  <Menu.Item value="unassign" onSelect={() => handleUnassign(row.id)}>
                    <IconWrapper><FiX size={14} /></IconWrapper>
                    Unassign
                  </Menu.Item>
                )}
                {(row.backendStatus === 'Assigned' || row.backendStatus === 'InProgress') && 
                 row.assignedTo && 
                 (row.assignedTo === currentUser.id || row.assignedToName === currentUser.name) && (
                  <Menu.Item value="start-review" onSelect={() => handleStartReview(row.id)}>
                    <IconWrapper><FiPlay size={14} /></IconWrapper>
                    Start Review
                  </Menu.Item>
                )}
                {row.status === 'IN PROGRESS' && (
                  <>
                    {row.requiresApproval && (
                      <Menu.Item value="submit-approval" onSelect={() => handleSubmitForApproval(row.id)}>
                        <IconWrapper><FiUserCheck size={14} /></IconWrapper>
                        Submit for Approval
                      </Menu.Item>
                    )}
                    <Menu.Item value="complete" onSelect={() => openActionModal(row, 'complete')}>
                      <IconWrapper><FiCheck size={14} /></IconWrapper>
                      Complete
                    </Menu.Item>
                  </>
                )}
                {row.status === 'RISK REVIEW' && (
                  <>
                    <Menu.Item value="approve" onSelect={() => openActionModal(row, 'approve')}>
                      <IconWrapper><FiCheck size={14} /></IconWrapper>
                      Approve
                    </Menu.Item>
                    <Menu.Item value="decline" onSelect={() => openActionModal(row, 'decline')}>
                      <IconWrapper><FiX size={14} /></IconWrapper>
                      Decline
                    </Menu.Item>
                  </>
                )}
                <Menu.Item value="refresh" onSelect={() => handleMarkForRefresh(row.id)}>
                  <IconWrapper><FiRefreshCw size={14} /></IconWrapper>
                  Mark for Refresh
                </Menu.Item>
                <Menu.Item value="comments" onSelect={() => openCommentsModal(row)}>
                  <IconWrapper><FiMessageSquare size={14} /></IconWrapper>
                  Comments
                </Menu.Item>
                <Menu.Item value="history" onSelect={() => openHistoryModal(row)}>
                  <IconWrapper><FiClock size={14} /></IconWrapper>
                  History
                </Menu.Item>
              </Menu.Content>
            </Menu.Positioner>
          </Menu.Root>
        </HStack>
      )
    }
  ];

  return (
    <Flex minH="100vh" bg="gray.50">
      <AdminSidebar />
      <PortalHeader />
      
      {/* Toast Notification */}
      {toast && (
        <Box
          position="fixed"
          top="20px"
          right="20px"
          zIndex={10000}
          maxW="400px"
        >
          <AlertBar
            status={toast.type}
            title={toast.title}
            description={toast.description}
            onClose={() => setToast(null)}
          />
        </Box>
      )}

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
        {/* Header Section */}
        <Box bg="white" borderBottom="1px" borderColor="gray.200" py="6" px="8" boxShadow="sm">
          <Flex justify="space-between" align="center" mb="6">
            <VStack align="start" gap="2">
              <Typography fontSize="3xl" fontWeight="bold" color="gray.900">
                Work Queue
              </Typography>
              <Typography fontSize="md" color="gray.600" fontWeight="normal">
                Manage and track work items across all onboarding cases
              </Typography>
            </VStack>
            <HStack gap="3">
              <Box width="320px">
                <Search
                  placeholder="Search work items..."
                  onSearchChange={handleSearchChange}
                />
              </Box>
              <Button 
                variant="secondary"
                size="sm"
                onClick={handleExport}
              >
                <IconWrapper>
                  <FiDownload size={16} />
                </IconWrapper>
                Export
              </Button>
            </HStack>
          </Flex>

            {/* View Tabs */}
            <TabsRoot defaultValue={viewType} onValueChange={(details: { value: string }) => setViewType(details.value as ViewType)}>
              <TabsList>
                <TabsTrigger value="all">All Items</TabsTrigger>
                <TabsTrigger value="my-items">My Items</TabsTrigger>
                <TabsTrigger value="pending-approvals">Pending Approvals</TabsTrigger>
                <TabsIndicator rounded="l2" />
              </TabsList>
            </TabsRoot>
        </Box>

        <Container maxW="8xl" py="8">
          <VStack gap="6" align="stretch" width="full">
            {/* Error Alert */}
            {error && (
              <AlertBar
                status="error"
                title="Error loading work queue"
                description={error}
              />
            )}

            {/* Status Filter Buttons */}
            {viewType === 'all' && (
              <HStack gap="2" wrap="wrap">
                <Button
                  size="sm"
                  variant={statusFilter === 'ALL' ? 'primary' : 'secondary'}
                  onClick={() => setStatusFilter('ALL')}
                  borderRadius="lg"
                >
                  All
                </Button>
                <Button
                  size="sm"
                  variant={statusFilter === 'SUBMITTED' ? 'primary' : 'secondary'}
                  onClick={() => setStatusFilter('SUBMITTED')}
                  borderRadius="lg"
                >
                  Submitted ({stats.submitted})
                </Button>
                <Button
                  size="sm"
                  variant={statusFilter === 'IN PROGRESS' ? 'primary' : 'secondary'}
                  onClick={() => setStatusFilter('IN PROGRESS')}
                  borderRadius="lg"
                >
                  In Progress ({stats.inProgress})
                </Button>
                <Button
                  size="sm"
                  variant={statusFilter === 'RISK REVIEW' ? 'primary' : 'secondary'}
                  onClick={() => setStatusFilter('RISK REVIEW')}
                  borderRadius="lg"
                >
                  Risk Review ({stats.riskReview})
                </Button>
                <Button
                  size="sm"
                  variant={statusFilter === 'COMPLETE' ? 'primary' : 'secondary'}
                  onClick={() => setStatusFilter('COMPLETE')}
                  borderRadius="lg"
                >
                  Complete ({stats.complete})
                </Button>
                <Button
                  size="sm"
                  variant={statusFilter === 'DECLINED' ? 'primary' : 'secondary'}
                  onClick={() => setStatusFilter('DECLINED')}
                  borderRadius="lg"
                >
                  Declined ({stats.declined})
                </Button>
              </HStack>
            )}

            {/* Stats Cards - Beautiful Mukuru Cards */}
            <SimpleGrid columns={{ base: 2, md: 3, lg: 6 }} gap="4">
              <Card 
                width="full" 
                bg="white" 
                p="6" 
                cursor="pointer" 
                onClick={() => setStatusFilter('ALL')}
                _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
                transition="all 0.2s"
                borderLeft="4px"
                borderLeftColor="gray.400"
                boxShadow="sm"
              >
                <VStack align="start" gap="3" width="full">
                  <HStack justify="space-between" width="full">
                    <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                      Total
                    </Typography>
                    <IconWrapper>
                      <FiTrendingUp size={18} color="#6B7280" />
                    </IconWrapper>
                  </HStack>
                  <Typography fontSize="3xl" fontWeight="bold" color="gray.900">
                    {stats.total.toLocaleString()}
                  </Typography>
                </VStack>
              </Card>
              
              <Card 
                width="full" 
                bg="white" 
                p="6" 
                cursor="pointer" 
                onClick={() => setStatusFilter('SUBMITTED')}
                _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
                transition="all 0.2s"
                borderLeft="4px"
                borderLeftColor="blue.500"
                boxShadow="sm"
              >
                <VStack align="start" gap="3" width="full">
                  <HStack justify="space-between" width="full">
                    <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                      Submitted
                    </Typography>
                    <IconWrapper>
                      <FiClockIcon size={18} color="#3182CE" />
                    </IconWrapper>
                </HStack>
                  <Typography fontSize="3xl" fontWeight="bold" color="blue.600">
                    {stats.submitted.toLocaleString()}
                  </Typography>
                </VStack>
              </Card>
              
              <Card 
                width="full" 
                bg="white" 
                p="6" 
                cursor="pointer" 
                onClick={() => setStatusFilter('IN PROGRESS')}
                _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
                transition="all 0.2s"
                borderLeft="4px"
                borderLeftColor="orange.500"
                boxShadow="sm"
              >
                <VStack align="start" gap="3" width="full">
                  <HStack justify="space-between" width="full">
                    <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                      In Progress
                    </Typography>
                    <IconWrapper>
                      <FiRefreshCw size={18} color="#DD6B20" />
                    </IconWrapper>
                  </HStack>
                  <Typography fontSize="3xl" fontWeight="bold" color="orange.600">
                    {stats.inProgress.toLocaleString()}
                  </Typography>
                          </VStack>
              </Card>
              
              <Card 
                width="full" 
                bg="white" 
                p="6" 
                cursor="pointer" 
                onClick={() => setStatusFilter('RISK REVIEW')}
                _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
                transition="all 0.2s"
                borderLeft="4px"
                borderLeftColor="red.500"
                boxShadow="sm"
              >
                <VStack align="start" gap="3" width="full">
                  <HStack justify="space-between" width="full">
                    <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                      Risk Review
                    </Typography>
                    <IconWrapper>
                      <FiAlertTriangle size={18} color="#E53E3E" />
                    </IconWrapper>
                              </HStack>
                  <Typography fontSize="3xl" fontWeight="bold" color="red.600">
                    {stats.riskReview.toLocaleString()}
                  </Typography>
                </VStack>
              </Card>
              
              <Card 
                width="full" 
                bg="white" 
                p="6" 
                cursor="pointer" 
                onClick={() => setStatusFilter('COMPLETE')}
                _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
                transition="all 0.2s"
                borderLeft="4px"
                borderLeftColor="green.500"
                boxShadow="sm"
              >
                <VStack align="start" gap="3" width="full">
                  <HStack justify="space-between" width="full">
                    <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                                    Complete
                    </Typography>
                    <IconWrapper>
                      <FiCheckCircle size={18} color="#38A169" />
                    </IconWrapper>
                  </HStack>
                  <Typography fontSize="3xl" fontWeight="bold" color="green.600">
                    {stats.complete.toLocaleString()}
                  </Typography>
                </VStack>
              </Card>
              
              <Card 
                width="full" 
                bg="white" 
                p="6" 
                cursor="pointer" 
                onClick={() => setStatusFilter('DECLINED')}
                _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
                transition="all 0.2s"
                borderLeft="4px"
                borderLeftColor="red.600"
                boxShadow="sm"
              >
                <VStack align="start" gap="3" width="full">
                  <HStack justify="space-between" width="full">
                    <Typography fontSize="sm" fontWeight="medium" color="gray.600">
                      Declined
                    </Typography>
                    <IconWrapper>
                      <FiXCircle size={18} color="#C53030" />
                    </IconWrapper>
                  </HStack>
                  <Typography fontSize="3xl" fontWeight="bold" color="red.600">
                    {stats.declined.toLocaleString()}
                  </Typography>
                </VStack>
              </Card>
            </SimpleGrid>

            {/* Work Queue DataTable */}
            <Box 
              bg="white" 
              borderRadius="xl" 
              boxShadow="0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)"
              border="1px solid"
              borderColor="gray.100"
              overflow="hidden"
              color="gray.900"
            >
              <DataTable
                key={`work-queue-${viewType}-${statusFilter}`}
                fetchData={fetchData}
                columns={columns as unknown as ColumnConfig<Record<string, unknown>>[]}
                tableId="work-queue"
                sortConfig={sortConfig ?? undefined}
                onSortChange={handleSortChange}
                emptyState={{
                  message: "No work queue items found",
                  content: (
                    <VStack gap="4" py="8">
                      <IconWrapper>
                        <FiFile size={48} color="#9CA3AF" />
                      </IconWrapper>
                      <Typography fontSize="lg" fontWeight="semibold" color="gray.700">
                        No work queue items found
                      </Typography>
                      <Typography fontSize="sm" color="gray.600" textAlign="center" maxW="400px">
                        Work items will appear here once they are created
                      </Typography>
                    </VStack>
                  )
                }}
              />
            </Box>
          </VStack>
        </Container>
      </Box>

      {/* Assign Modal */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Assign Work Item"
        size="small"
        closeOnBackdropClick={true}
        closeOnEsc={true}
      >
        <ModalHeader>
          <HStack gap="3" align="center" mb="1">
            <Box
              p="2"
              borderRadius="lg"
              bgGradient="linear(to-br, orange.100, orange.200)"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <IconWrapper><FiUserCheck size={16} color="#DD6B20" /></IconWrapper>
            </Box>
            <VStack align="start" gap="0">
              <Typography fontSize="lg" fontWeight="700" color="gray.900">
                Assign Work Item
              </Typography>
              <Typography fontSize="sm" color="gray.600" mt="0.5">
                Assign this work item to a user
              </Typography>
            </VStack>
          </HStack>
        </ModalHeader>
        <ModalBody>
          <VStack gap="5" align="stretch">
            <Typography fontSize="sm" color="gray.700">
              Assign work item: <strong>{selectedApp?.workItemNumber || selectedApp?.id}</strong>
            </Typography>
            <Field.Root>
              <Field.Label fontSize="sm" fontWeight="600" color="gray.700" mb="2">
                Assign to
              </Field.Label>
              <Checkbox
                checked={assignToSelf}
                onCheckedChange={(details) => {
                  setAssignToSelf(details.checked === true);
                  if (details.checked === true) {
                    setAssignToUserId(currentUser.id);
                    setAssignToUserName(currentUser.name);
                  }
                }}
              >
                Assign to me ({currentUser.name})
              </Checkbox>
            </Field.Root>
            {!assignToSelf && (
              <Input
                label="User ID"
                value={assignToUserId}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAssignToUserId(e.target.value)}
                placeholder="Enter user ID"
              />
            )}
            {!assignToSelf && (
              <Input
                label="User Name"
                value={assignToUserName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAssignToUserName(e.target.value)}
                placeholder="Enter user name"
              />
            )}
          </VStack>
        </ModalBody>
        <ModalFooter>
          <HStack gap="3" justify="flex-end" w="full">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setAssignModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleAssign}
            >
              Assign
            </Button>
          </HStack>
        </ModalFooter>
      </Modal>

      {/* Action Modal */}
      <Modal
        isOpen={actionModalOpen}
        onClose={() => setActionModalOpen(false)}
        title={
          actionType === 'start-review' ? 'Start Review' :
          actionType === 'approve' ? 'Approve Work Item' :
          actionType === 'decline' ? 'Decline Work Item' :
          actionType === 'complete' ? 'Complete Work Item' : ''
        }
        size="small"
        closeOnBackdropClick={true}
        closeOnEsc={true}
      >
        <ModalHeader>
          <Typography fontSize="lg" fontWeight="700" color="gray.900">
            {actionType === 'start-review' && 'Start Review'}
            {actionType === 'approve' && 'Approve Work Item'}
            {actionType === 'decline' && 'Decline Work Item'}
            {actionType === 'complete' && 'Complete Work Item'}
          </Typography>
        </ModalHeader>
        <ModalBody>
              <VStack gap="5" align="stretch">
                <Typography fontSize="sm" color="gray.700">
                  Work Item: <strong>{selectedApp?.workItemNumber || selectedApp?.id}</strong>
                </Typography>
                {actionType === 'decline' && (
                  <Field.Root required>
                    <Field.Label fontSize="sm" fontWeight="600" color="gray.700" mb="2">
                      Reason for Decline
                    </Field.Label>
                    <Textarea
                      value={declineReason}
                      onChange={(e) => setDeclineReason(e.target.value)}
                      placeholder="Please provide a reason for declining this application..."
                      rows={4}
                      borderRadius="md"
                      borderWidth="1.5px"
                      borderColor="gray.300"
                      fontSize="sm"
                      color="gray.900"
                      _focus={{
                        borderColor: "red.400",
                        boxShadow: "0 0 0 1px red.400"
                      }}
                    />
                  </Field.Root>
                )}
                {(actionType === 'approve' || actionType === 'complete') && (
                  <Field.Root>
                    <Field.Label fontSize="sm" fontWeight="600" color="gray.700" mb="2">
                      Notes <Typography as="span" fontSize="sm" color="gray.400" fontWeight="400">(Optional)</Typography>
                    </Field.Label>
                    <Textarea
                      value={actionNotes}
                      onChange={(e) => setActionNotes(e.target.value)}
                      placeholder="Add any notes or comments..."
                      rows={4}
                      borderRadius="md"
                      borderWidth="1.5px"
                      borderColor="gray.300"
                      fontSize="sm"
                      color="gray.900"
                      _focus={{
                        borderColor: "green.400",
                        boxShadow: "0 0 0 1px green.400"
                      }}
                    />
                  </Field.Root>
                )}
              </VStack>
        </ModalBody>
        <ModalFooter>
          <HStack gap="3" justify="flex-end" w="full">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setActionModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleAction}
              disabled={actionType === 'decline' && !declineReason.trim()}
            >
              {actionType === 'start-review' && 'Start Review'}
              {actionType === 'approve' && 'Approve'}
              {actionType === 'decline' && 'Decline'}
              {actionType === 'complete' && 'Complete'}
            </Button>
          </HStack>
        </ModalFooter>
      </Modal>

      {/* Comments Modal */}
      <Modal
        isOpen={commentsModalOpen}
        onClose={() => setCommentsModalOpen(false)}
        size="large"
        closeOnBackdropClick={true}
        closeOnEsc={true}
      >
        <ModalHeader>
          <HStack gap="3" align="center" mb="1">
            <Box
              p="2"
              borderRadius="lg"
              bgGradient="linear(to-br, blue.100, blue.200)"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <IconWrapper><FiMessageSquare size={16} color="#3182CE" /></IconWrapper>
            </Box>
            <VStack align="start" gap="0">
              <Typography fontSize="lg" fontWeight="700" color="gray.900">
                Comments - {selectedApp?.workItemNumber || selectedApp?.id}
              </Typography>
              <Typography fontSize="sm" color="gray.600" mt="0.5">
                View and add comments for this work item
              </Typography>
            </VStack>
          </HStack>
        </ModalHeader>
        <ModalBody>
              <VStack gap="5" align="stretch">
                <Box maxH="400px" overflowY="auto">
                  {comments.length === 0 ? (
                        <Typography color="gray.600" fontSize="sm">No comments yet</Typography>
                  ) : (
                    <VStack gap="3" align="stretch">
                      {comments.map((comment: any, idx: number) => (
                        <Box key={idx} p="3" bg="gray.50" borderRadius="md">
                          <HStack justify="space-between" mb="2">
                                <Typography fontWeight="semibold" fontSize="sm" color="gray.900">{comment.createdBy || 'Unknown'}</Typography>
                                <Typography fontSize="xs" color="gray.600">
                              {new Date(comment.createdAt).toLocaleString()}
                                </Typography>
                          </HStack>
                              <Typography fontSize="sm" color="gray.700">{comment.text}</Typography>
                        </Box>
                      ))}
                    </VStack>
                  )}
                </Box>
                <Field.Root>
                  <Field.Label fontSize="sm" fontWeight="600" color="gray.700" mb="2">
                    Add Comment
                  </Field.Label>
                  <Textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Enter your comment..."
                    rows={3}
                    borderRadius="md"
                    borderWidth="1.5px"
                    borderColor="gray.300"
                    fontSize="sm"
                    color="gray.900"
                    _focus={{
                      borderColor: "orange.400",
                      boxShadow: "0 0 0 1px orange.400"
                    }}
                  />
                </Field.Root>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleAddComment}
                  disabled={!newComment.trim()}
                >
                  Add Comment
                </Button>
              </VStack>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCommentsModalOpen(false)}
          >
            Close
          </Button>
        </ModalFooter>
      </Modal>

      {/* History Modal */}
      <Modal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title={`History - ${selectedApp?.workItemNumber || selectedApp?.id}`}
        size="large"
        closeOnBackdropClick={true}
        closeOnEsc={true}
      >
        <ModalHeader>
          <Typography fontSize="lg" fontWeight="700" color="gray.900">
            History - {selectedApp?.workItemNumber || selectedApp?.id}
          </Typography>
        </ModalHeader>
        <ModalBody>
              <Box maxH="500px" overflowY="auto">
                {history.length === 0 ? (
                        <Typography color="gray.600" fontSize="sm">No history available</Typography>
                ) : (
                  <VStack gap="2" align="stretch">
                    {history.map((entry: any, idx: number) => (
                      <Box key={idx} p="3" borderLeft="3px" borderColor="orange.500" bg="gray.50" borderRadius="md">
                        <HStack justify="space-between" mb="1">
                              <Typography fontWeight="semibold" fontSize="sm" color="gray.900">{entry.action || entry.description}</Typography>
                              <Typography fontSize="xs" color="gray.600">
                            {new Date(entry.timestamp || entry.createdAt).toLocaleString()}
                              </Typography>
                        </HStack>
                        {entry.performedBy && (
                              <Typography fontSize="xs" color="gray.600">By: {entry.performedBy}</Typography>
                        )}
                      </Box>
                    ))}
                  </VStack>
                )}
              </Box>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setHistoryModalOpen(false)}
          >
            Close
          </Button>
        </ModalFooter>
      </Modal>

      {/* Toaster is rendered automatically by Chakra UI */}
    </Flex>
  );
}
