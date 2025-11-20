"use client";

import { 
  Box, 
  Container, 
  VStack, 
  HStack,
  SimpleGrid,
  Flex,
  Spinner,
  Menu,
  Image
} from "@chakra-ui/react";
import { Pagination, Typography, Link as MukuruLink, Search, DataTable, Button, Modal, ModalHeader, ModalBody, ModalFooter, AlertBar, Tag, IconWrapper } from "@/lib/mukuruImports";
import type { ColumnConfig } from "@mukuru/mukuru-react-components";
import { 
  FiSearch, 
  FiFilter, 
  FiDownload, 
  FiEye,
  FiFileText,
  FiCalendar,
  FiUser,
  FiRefreshCw,
  FiMoreVertical,
  FiX
} from "react-icons/fi";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import AdminSidebar from "../../components/AdminSidebar";

const DOCUMENT_API_BASE_URL = process.env.NEXT_PUBLIC_DOCUMENT_API_BASE_URL || 'http://localhost:8008';

interface Document {
  id: string;
  documentNumber: string;
  caseId: string;
  partnerId: string;
  type: number;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  bucketName: string;
  uploadedAt: string;
  uploadedBy: string;
}

const getDocumentTypeName = (type: number): string => {
  const types: Record<number, string> = {
    1: "Passport",
    2: "Driver's License",
    3: "National ID",
    4: "Proof of Address",
    5: "Bank Statement",
    6: "Tax Document",
    7: "Business Registration",
    8: "Articles of Incorporation",
    9: "Shareholder Registry",
    10: "Financial Statements",
    99: "Other"
  };
  return types[type] || "Unknown";
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

// Define columns for DataTable
const getDocumentColumns = (
  handleView: (doc: Document) => void,
  handleDownload: (doc: Document) => void
): ColumnConfig<Document>[] => [
  {
    field: 'fileName',
    header: 'File Name',
    sortable: true,
    minWidth: '250px',
    render: (value: any, row: Document) => (
      <HStack gap="2">
        <IconWrapper><FiFileText size={16} color="#DD6B20" /></IconWrapper>
        <Typography 
          fontSize="sm" 
          fontWeight="medium" 
          color="orange.600"
          cursor="pointer"
          _hover={{ textDecoration: "underline" }}
          onClick={() => handleView(row)}
        >
          {value as string}
        </Typography>
      </HStack>
    )
  },
  {
    field: 'type',
    header: 'Type',
    sortable: true,
    minWidth: '120px',
    render: (value: any) => (
      <Tag variant="info">
        {getDocumentTypeName(value as number)}
      </Tag>
    )
  },
  {
    field: 'caseId',
    header: 'Case ID',
    sortable: true,
    minWidth: '150px',
    render: (value: any, row: Document) => (
      <MukuruLink href={`/applications/${row.caseId}`}>
        <Typography fontSize="sm" color="orange.600" _hover={{ textDecoration: "underline" }}>
          {(value as string).substring(0, 8)}...
        </Typography>
      </MukuruLink>
    )
  },
  {
    field: 'sizeBytes',
    header: 'Size',
    sortable: true,
    minWidth: '100px',
    render: (value: any) => (
      <Typography fontSize="sm" color="gray.600">
        {formatFileSize(value as number)}
      </Typography>
    )
  },
  {
    field: 'uploadedBy',
    header: 'Uploaded By',
    sortable: true,
    minWidth: '150px',
    render: (value: any) => (
      <Typography fontSize="sm" color="gray.600">
        {value as string}
      </Typography>
    )
  },
  {
    field: 'uploadedAt',
    header: 'Uploaded At',
    sortable: true,
    minWidth: '150px',
    render: (value: any) => (
      <HStack gap="2">
        <IconWrapper><FiCalendar size={16} color="#9CA3AF" /></IconWrapper>
        <Typography fontSize="sm" color="gray.600">
          {new Date(value as string).toLocaleDateString()}
        </Typography>
      </HStack>
    )
  }
];

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 50;
  // Toast notifications
  const [toast, setToast] = useState<{ title: string; description: string; type: 'success' | 'error' | 'warning' | 'info' } | null>(null);
  
  const showToast = (title: string, description: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', duration: number = 5000) => {
    setToast({ title, description, type });
    setTimeout(() => setToast(null), duration);
  };
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewingDocument, setViewingDocument] = useState<Document | null>(null);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const skip = (page - 1) * pageSize;
      const url = `/api/proxy/api/v1/documents?skip=${skip}&take=${pageSize}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to load documents: ${response.statusText}`);
      }
      
      const data = await response.json();
      setDocuments(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      console.error('Error loading documents:', err);
      setError(err instanceof Error ? err.message : 'Failed to load documents');
      setDocuments([]);
      showToast('Error loading documents', err instanceof Error ? err.message : 'Failed to load documents', 'error', 5000);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const getDocumentUrl = async (document: Document): Promise<string | null> => {
    try {
      // Use proxy endpoint to avoid CORS and signature issues
      return `/api/proxy-document?storageKey=${encodeURIComponent(document.storageKey)}`;
    } catch (err) {
      console.error('Error getting document URL:', err);
      return null;
    }
  };

  const handleView = async (document: Document) => {
    try {
      setViewingDocument(document);
      setViewerOpen(true);
      const url = await getDocumentUrl(document);
      if (url) {
        setViewerUrl(url);
      } else {
        showToast('View failed', 'Could not load document. Please try downloading instead.', 'error', 5000);
        setViewerOpen(false);
        setViewingDocument(null);
      }
    } catch (err) {
      console.error('Error viewing document:', err);
      showToast('View failed', err instanceof Error ? err.message : 'Failed to view document', 'error', 5000);
    }
  };

  const handleDownload = async (document: Document) => {
    try {
      const url = await getDocumentUrl(document);
      if (url) {
        window.open(url, '_blank');
      } else {
        throw new Error('No download URL returned');
      }
    } catch (err) {
      console.error('Error downloading document:', err);
      showToast('Download failed', err instanceof Error ? err.message : 'Failed to download document', 'error', 5000);
    }
  };

  const isImageFile = (fileName: string, contentType: string): boolean => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
    const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
    return imageExtensions.includes(ext) || contentType.startsWith('image/');
  };

  const filteredDocuments = documents.filter(doc => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      doc.fileName.toLowerCase().includes(search) ||
      doc.documentNumber.toLowerCase().includes(search) ||
      doc.caseId.toLowerCase().includes(search) ||
      getDocumentTypeName(doc.type).toLowerCase().includes(search) ||
      doc.uploadedBy.toLowerCase().includes(search)
    );
  });

  const totalPages = Math.ceil(total / pageSize);

  if (loading && documents.length === 0) {
    return (
      <Box>
        <AdminSidebar />
        <Box ml="240px" p="8" bg="gray.50" minH="100vh">
          <Container maxW="7xl">
            <Flex justify="center" align="center" minH="400px">
              <VStack gap="4">
                <Spinner size="xl" color="orange.500" />
                <Typography color="gray.600">Loading documents...</Typography>
              </VStack>
            </Flex>
          </Container>
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      <AdminSidebar />
      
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
      
      <Box ml="240px" p="8" bg="gray.50" minH="100vh">
        <Container maxW="7xl">
          <VStack gap="6" align="stretch">
            {/* Header */}
            <Flex justify="space-between" align="center">
              <VStack align="start" gap="1">
                <Typography fontSize="3xl" fontWeight="bold" color="gray.800">
                  Documents
                </Typography>
                <Typography color="gray.600">
                  View and manage all uploaded documents
                </Typography>
              </VStack>
              
              <HStack gap="3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => loadDocuments()}
                >
                  <IconWrapper><FiRefreshCw size={16} /></IconWrapper>
                  Refresh
                </Button>
              </HStack>
            </Flex>

            {/* Search and Filters */}
            <HStack gap="4">
              <Box flex="1" maxW="400px">
                <Search
                  placeholder="Search documents by name, case ID, type, or uploader..."
                  onSearchChange={(query) => setSearchTerm(query)}
                />
              </Box>
            </HStack>

            {/* Error Alert */}
            {error && (
              <Box 
                bg="red.50" 
                border="1px" 
                borderColor="red.200" 
                borderRadius="lg" 
                p="4"
              >
                <HStack gap="2">
                  <IconWrapper><FiFileText size={20} color="#E53E3E" /></IconWrapper>
                  <VStack align="start" gap="1" flex="1">
                    <Typography fontWeight="semibold" color="red.700">Error loading documents</Typography>
                    <Typography fontSize="sm" color="red.600">{error}</Typography>
                  </VStack>
                </HStack>
              </Box>
            )}

            {/* Documents Table */}
            <Box bg="white" borderRadius="lg" boxShadow="sm" overflow="hidden">
              <DataTable
                data={filteredDocuments as unknown as Record<string, unknown>[]}
                columns={getDocumentColumns(handleView, handleDownload) as unknown as ColumnConfig[]}
                loading={loading}
                emptyState={{
                  message: "No documents found",
                  content: (
                        <VStack gap="2">
                          <IconWrapper><FiFileText size={32} color="#9CA3AF" /></IconWrapper>
                      <Typography color="gray.500">No documents found</Typography>
                        </VStack>
                  )
                }}
                actionColumn={{
                  header: 'Actions',
                  width: '150px',
                  render: (row) => (
                          <HStack gap="2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                        onClick={() => handleView(row as unknown as Document)}
                              title="View document"
                            >
                              <IconWrapper><FiEye size={16} /></IconWrapper>
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                        onClick={() => handleDownload(row as unknown as Document)}
                              title="Download document"
                            >
                              <IconWrapper><FiDownload size={16} /></IconWrapper>
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                        onClick={() => window.open(`/applications/${row.caseId}`, '_blank')}
                              title="View application"
                            >
                              <IconWrapper><FiFileText size={16} /></IconWrapper>
                            </Button>
                          </HStack>
                  )
                }}
              />
            </Box>

            {/* Pagination */}
            {totalPages > 1 && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                totalItems={total}
                pageSize={pageSize}
              />
            )}
          </VStack>
        </Container>
      </Box>

      {/* Document Viewer Modal */}
      <Modal
        isOpen={viewerOpen}
        onClose={() => {
          setViewerOpen(false);
          setViewingDocument(null);
          setViewerUrl(null);
        }}
        size="large"
        closeOnBackdropClick={true}
        closeOnEsc={true}
      >
        <ModalHeader>
          <HStack justify="space-between" align="center" width="full">
            <VStack align="start" gap="0">
              <Typography fontSize="lg" fontWeight="700">
                {viewingDocument?.fileName}
              </Typography>
              <Typography fontSize="sm" color="gray.600">
                    {viewingDocument && getDocumentTypeName(viewingDocument.type)} • {viewingDocument && formatFileSize(viewingDocument.sizeBytes)}
              </Typography>
            </VStack>
            <HStack gap="2">
              {viewingDocument && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleDownload(viewingDocument)}
                >
                  <IconWrapper><FiDownload size={16} /></IconWrapper>
                  Download
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setViewerOpen(false);
                  setViewingDocument(null);
                  setViewerUrl(null);
                }}
              >
                <IconWrapper><FiX size={16} /></IconWrapper>
              </Button>
            </HStack>
          </HStack>
        </ModalHeader>
        <ModalBody>
              {viewerUrl && viewingDocument ? (
                isImageFile(viewingDocument.fileName, viewingDocument.contentType) ? (
                  <Box p="4" bg="gray.50" display="flex" justifyContent="center" alignItems="center" minH="400px">
                    <Image
                      src={viewerUrl}
                      alt={viewingDocument.fileName}
                      maxW="100%"
                      maxH="70vh"
                      objectFit="contain"
                      borderRadius="md"
                    />
                  </Box>
                ) : (
                  <Box p="4" bg="gray.50" minH="400px">
                    <iframe
                      src={viewerUrl}
                      style={{
                        width: '100%',
                        height: '70vh',
                        border: 'none',
                        borderRadius: '8px'
                      }}
                      title={viewingDocument.fileName}
                    />
                  </Box>
                )
              ) : (
                <Flex justify="center" align="center" minH="400px">
                  <VStack gap="4">
                    <Spinner size="xl" color="orange.500" />
                    <Typography color="gray.600">Loading document...</Typography>
                  </VStack>
                </Flex>
              )}
        </ModalBody>
      </Modal>
    </Box>
  );
}

