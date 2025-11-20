"use client";

import { 
  Box, 
  Container, 
  VStack, 
  HStack,
  SimpleGrid,
  Flex,
  Spinner,
  Textarea
} from "@chakra-ui/react";
import { Search, Typography, Button, Tag, Input, IconWrapper } from "@/lib/mukuruImports";
import { 
  FiSearch, 
  FiFilter, 
  FiPlus, 
  FiEdit,
  FiTrash2,
  FiCheckSquare,
  FiFileText,
  FiDownload,
  FiUpload,
  FiSettings
} from "react-icons/fi";
import { useState, useEffect } from "react";
import { SweetAlert } from "../../utils/sweetAlert";
import AdminSidebar from "../../components/AdminSidebar";
import { checklistApiService } from "../../services/checklistApi";

interface Checklist {
  id: string;
  name: string;
  entityType: string;
  description: string;
  items: ChecklistItem[];
  lastUpdated: string;
  isActive: boolean;
  version: string;
  createdBy: string;
}

interface ChecklistItem {
  id: string;
  description: string;
  isRequired: boolean;
  category: string;
  order: number;
  guidelines?: string;
}

export default function ChecklistsPage() {
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [selectedChecklist, setSelectedChecklist] = useState<Checklist | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [newItem, setNewItem] = useState({
    description: "",
    category: "",
    isRequired: false,
    guidelines: ""
  });

  useEffect(() => {
    loadChecklists();
  }, []);

  const loadChecklists = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await checklistApiService.getAllChecklists();
      setChecklists(data);
    } catch (err) {
      console.error("Failed to load checklists:", err);
      setError(err instanceof Error ? err.message : "Failed to load checklists. Please ensure the backend services are running.");
      setChecklists([]);
    } finally {
      setLoading(false);
    }
  };

  const getEntityTypeColor = (entityType: string) => {
    switch (entityType) {
      case 'Private Company': return 'blue';
      case 'NPO': return 'green';
      case 'Government': return 'purple';
      case 'Publicly Listed': return 'orange';
      default: return 'gray';
    }
  };

  const filteredChecklists = checklists.filter(checklist => {
    const matchesSearch = checklist.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         checklist.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesEntity = entityFilter === "ALL" || checklist.entityType === entityFilter;
    return matchesSearch && matchesEntity;
  });

  const addNewItem = async () => {
    if (!newItem.description || !newItem.category) {
      await SweetAlert.warning('Validation Error', 'Please fill in description and category');
      return;
    }

    if (!selectedChecklist) return;

    const item: ChecklistItem = {
      id: `ITEM-${Date.now()}`,
      description: newItem.description,
      category: newItem.category,
      isRequired: newItem.isRequired,
      order: selectedChecklist.items.length + 1,
      guidelines: newItem.guidelines
    };

    setChecklists(prev => prev.map(checklist => 
      checklist.id === selectedChecklist.id 
        ? {
            ...checklist,
            items: [...checklist.items, item],
            lastUpdated: new Date().toISOString().split('T')[0]
          }
        : checklist
    ));

    setSelectedChecklist(prev => prev ? {
      ...prev,
      items: [...prev.items, item],
      lastUpdated: new Date().toISOString().split('T')[0]
    } : null);

    setNewItem({ description: "", category: "", isRequired: false, guidelines: "" });
  };

  const removeItem = (itemId: string) => {
    if (!selectedChecklist) return;

    setChecklists(prev => prev.map(checklist => 
      checklist.id === selectedChecklist.id 
        ? {
            ...checklist,
            items: checklist.items.filter(item => item.id !== itemId),
            lastUpdated: new Date().toISOString().split('T')[0]
          }
        : checklist
    ));

    setSelectedChecklist(prev => prev ? {
      ...prev,
      items: prev.items.filter(item => item.id !== itemId),
      lastUpdated: new Date().toISOString().split('T')[0]
    } : null);
  };

  if (loading) {
    return (
      <Box>
        <AdminSidebar />
        <Box ml="240px" p="8" bg="gray.50" minH="100vh">
          <Flex justify="center" align="center" h="400px">
            <Spinner size="xl" color="orange.500" />
          </Flex>
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      <AdminSidebar />
      <Box ml="240px" p="8" bg="gray.50" minH="100vh">
      <Container maxW="7xl">
        <VStack gap="6" align="stretch">
          {/* Header */}
          <Flex justify="space-between" align="center">
            <VStack align="start" gap="1">
              <Typography fontSize="3xl" fontWeight="bold" color="gray.800">
                Checklists
              </Typography>
              <Typography color="gray.600">
                Manage entity-specific onboarding checklists
              </Typography>
            </VStack>
            
            <HStack gap="3">
              <Button
                variant="primary"
                size="sm"
              >
                <IconWrapper><FiPlus size={16} /></IconWrapper>
                New Checklist
              </Button>
            </HStack>
          </Flex>

          {/* Search and Filters */}
          <Box bg="white" p="6" borderRadius="lg" boxShadow="sm">
            <HStack gap="4">
              <Box flex="1" maxW="400px">
                <Search
                  placeholder="Search checklists..."
                  onSearchChange={(query) => setSearchTerm(query)}
                />
              </Box>
              
              <select
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: "6px",
                  border: "1px solid #E2E8F0",
                  backgroundColor: "white"
                }}
              >
                <option value="ALL">All Entity Types</option>
                <option value="Private Company">Private Company</option>
                <option value="NPO">NPO</option>
                <option value="Government">Government</option>
                <option value="Publicly Listed">Publicly Listed</option>
              </select>
            </HStack>
          </Box>

          {/* Error Message */}
          {error && (
            <Box bg="red.50" border="1px" borderColor="red.200" borderRadius="lg" p="4" mb="4">
              <Typography color="red.800" fontWeight="medium">Error loading checklists</Typography>
              <Typography color="red.600" fontSize="sm" mt="1">{error}</Typography>
            </Box>
          )}

          <Flex gap="6" height="600px">
            {/* Checklists List */}
            <Box flex="1" bg="white" borderRadius="lg" boxShadow="sm" overflow="hidden">
              <Box p="4" borderBottom="1px" borderColor="gray.200">
                <Typography fontSize="lg" fontWeight="semibold" color="gray.800">
                  Available Checklists
                </Typography>
              </Box>
              
              <Box overflowY="auto" height="calc(100% - 60px)">
                {filteredChecklists.map((checklist) => (
                  <Box
                    key={checklist.id}
                    p="4"
                    borderBottom="1px"
                    borderColor="gray.100"
                    cursor="pointer"
                    bg={checklist.id === selectedChecklist?.id ? "orange.50" : "white"}
                    _hover={{ bg: checklist.id === selectedChecklist?.id ? "orange.50" : "gray.50" }}
                    onClick={() => setSelectedChecklist(checklist)}
                  >
                    <VStack gap="2" align="stretch">
                      <Flex justify="space-between" align="start">
                        <VStack align="start" gap="1">
                          <Typography fontSize="md" fontWeight="semibold" color="gray.800">
                            {checklist.name}
                          </Typography>
                          <Typography fontSize="sm" color="gray.600">
                            {checklist.description}
                          </Typography>
                        </VStack>
                        
                        <VStack gap="1" align="end">
                          <Tag variant={getEntityTypeColor(checklist.entityType) === 'blue' ? 'info' : getEntityTypeColor(checklist.entityType) === 'green' ? 'success' : getEntityTypeColor(checklist.entityType) === 'orange' ? 'warning' : 'info'}>
                            {checklist.entityType}
                          </Tag>
                          <Tag variant={checklist.isActive ? 'success' : 'inactive'}>
                            {checklist.isActive ? "Active" : "Inactive"}
                          </Tag>
                        </VStack>
                      </Flex>
                      
                      <HStack justify="space-between" fontSize="sm" color="gray.600">
                        <Typography>Items: {checklist.items.length}</Typography>
                        <Typography>Required: {checklist.items.filter(item => item.isRequired).length}</Typography>
                        <Typography>Version: {checklist.version}</Typography>
                      </HStack>
                      
                      <Typography fontSize="xs" color="gray.500">
                        Created by {checklist.createdBy} • Updated {new Date(checklist.lastUpdated).toLocaleDateString()}
                      </Typography>
                    </VStack>
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Checklist Details */}
            <Box flex="1" bg="white" borderRadius="lg" boxShadow="sm" overflow="hidden">
              {selectedChecklist ? (
                <VStack gap="0" align="stretch" height="100%">
                  {/* Header */}
                  <Box p="4" borderBottom="1px" borderColor="gray.200" bg="gray.50">
                    <VStack gap="2" align="stretch">
                      <Flex justify="space-between" align="start">
                        <VStack align="start" gap="1">
                          <Typography fontSize="lg" fontWeight="semibold" color="gray.800">
                            {selectedChecklist.name}
                          </Typography>
                          <Typography fontSize="sm" color="gray.600">
                            {selectedChecklist.description}
                          </Typography>
                        </VStack>
                        
                        <HStack gap="2">
                          <Tag variant={getEntityTypeColor(selectedChecklist.entityType) === 'blue' ? 'info' : getEntityTypeColor(selectedChecklist.entityType) === 'green' ? 'success' : getEntityTypeColor(selectedChecklist.entityType) === 'orange' ? 'warning' : 'info'}>
                            {selectedChecklist.entityType}
                          </Tag>
                          <Tag variant={selectedChecklist.isActive ? 'success' : 'inactive'}>
                            {selectedChecklist.isActive ? "Active" : "Inactive"}
                          </Tag>
                        </HStack>
                      </Flex>
                      
                      <HStack gap="4" fontSize="sm" color="gray.600">
                        <Typography>Version: {selectedChecklist.version}</Typography>
                        <Typography>Items: {selectedChecklist.items.length}</Typography>
                        <Typography>Required: {selectedChecklist.items.filter(item => item.isRequired).length}</Typography>
                      </HStack>
                    </VStack>
                  </Box>

                  {/* Checklist Items */}
                  <Box p="4" flex="1" overflowY="auto">
                    <VStack gap="3" align="stretch">
                      {selectedChecklist.items.map((item) => (
                        <Box
                          key={item.id}
                          p="3"
                          border="1px"
                          borderColor="gray.200"
                          borderRadius="md"
                          bg="gray.50"
                        >
                          <VStack gap="2" align="stretch">
                            <Flex justify="space-between" align="start">
                              <HStack gap="2">
                                <IconWrapper><FiCheckSquare size={16} color={item.isRequired ? "#E53E3E" : "#9CA3AF"} /></IconWrapper>
                                <Typography fontSize="sm" fontWeight="medium" color="gray.800">
                                  {item.description}
                                </Typography>
                              </HStack>
                              
                              <HStack gap="1">
                                <Tag variant="info">
                                  {item.category}
                                </Tag>
                                {item.isRequired && (
                                  <Tag variant="danger">
                                    Required
                                  </Tag>
                                )}
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => removeItem(item.id)}
                                >
                                  <IconWrapper><FiTrash2 size={14} /></IconWrapper>
                                </Button>
                              </HStack>
                            </Flex>
                            
                            {item.guidelines && (
                              <Typography fontSize="xs" color="gray.600" pl="6">
                                {item.guidelines}
                              </Typography>
                            )}
                          </VStack>
                        </Box>
                      ))}
                    </VStack>
                  </Box>

                  {/* Add New Item */}
                  <Box p="4" borderTop="1px" borderColor="gray.200" bg="gray.50">
                    <VStack gap="3" align="stretch">
                      <Typography fontSize="sm" fontWeight="medium" color="gray.700">
                        Add New Item:
                      </Typography>
                      
                      <Input
                        placeholder="Item description"
                        value={newItem.description}
                        onChange={(e) => setNewItem(prev => ({ ...prev, description: e.target.value }))}
                      />
                      
                      <HStack gap="2">
                        <Input
                          placeholder="Category"
                          value={newItem.category}
                          onChange={(e) => setNewItem(prev => ({ ...prev, category: e.target.value }))}
                        />
                        
                        <HStack gap="2">
                          <Box
                            as="button"
                            w="4"
                            h="4"
                            bg={newItem.isRequired ? "#FF6B35" : "white"}
                            border="2px"
                            borderColor={newItem.isRequired ? "#FF6B35" : "gray.300"}
                            borderRadius="sm"
                            position="relative"
                            transition="all 0.2s"
                            onClick={() => setNewItem(prev => ({ ...prev, isRequired: !prev.isRequired }))}
                          >
                            {newItem.isRequired && (
                              <IconWrapper style={{ position: "absolute", top: "-2px", left: "-2px" }}><FiCheckSquare size={12} color="white" /></IconWrapper>
                            )}
                          </Box>
                          <Typography fontSize="sm" color="gray.700">Required</Typography>
                        </HStack>
                      </HStack>
                      
                      <Textarea
                        placeholder="Guidelines (optional)"
                        value={newItem.guidelines}
                        onChange={(e) => setNewItem(prev => ({ ...prev, guidelines: e.target.value }))}
                        size="sm"
                        rows={2}
                        resize="none"
                      />
                      
                      <HStack justify="space-between">
                        <Button
                          size="sm"
                          variant="secondary"
                        >
                          <IconWrapper><FiDownload size={16} /></IconWrapper>
                          Export Checklist
                        </Button>
                        
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={addNewItem}
                        >
                          <IconWrapper><FiPlus size={16} /></IconWrapper>
                          Add Item
                        </Button>
                      </HStack>
                    </VStack>
                  </Box>
                </VStack>
              ) : (
                <Flex justify="center" align="center" height="100%">
                  <VStack gap="4">
                    <IconWrapper><FiFileText size={48} color="#9CA3AF" /></IconWrapper>
                    <Typography fontSize="lg" color="gray.600">
                      Select a checklist to view details
                    </Typography>
                  </VStack>
                </Flex>
              )}
            </Box>
          </Flex>
        </VStack>
      </Container>
      </Box>
    </Box>
  );
}
