"use client";

import {
  Box,
  Container,
  VStack,
  HStack,
  Flex,
  Spinner
} from "@chakra-ui/react";
import { Typography, Tag, Button, IconWrapper, AlertBar } from "@/lib/mukuruImports";
import { FiFileText, FiEdit3, FiPlus, FiTrash2 } from "react-icons/fi";
import AdminSidebar from "../../components/AdminSidebar";
import Link from "next/link";
import { useState, useEffect } from "react";
import { entityConfigApiService, EntityType, Requirement } from "../../services/entityConfigApi";
import { SweetAlert } from "../../utils/sweetAlert";

export default function EntityTypesPage() {
  const [entityTypes, setEntityTypes] = useState<EntityType[]>([]);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [entityTypesData, requirementsData] = await Promise.all([
        entityConfigApiService.getEntityTypes(false, true),
        entityConfigApiService.getRequirements(false)
      ]);
      setEntityTypes(entityTypesData);
      setRequirements(requirementsData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load entity types';
      setError(errorMessage);
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const result = await SweetAlert.confirm(
      'Delete Entity Type',
      'Are you sure you want to delete this entity type? This action cannot be undone.',
      'Yes, delete it!',
      'Cancel',
      'warning'
    );
    
    if (!result.isConfirmed) return;
    
    try {
      setDeleting(id);
      SweetAlert.loading('Deleting...', 'Please wait while we delete the entity type.');
      await entityConfigApiService.deleteEntityType(id);
      setEntityTypes(prev => prev.filter(et => et.id !== id));
      setError(null);
      SweetAlert.close();
      await SweetAlert.success('Deleted!', 'Entity type has been deleted successfully.');
    } catch (err) {
      SweetAlert.close();
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete entity type';
      setError(errorMessage);
      console.error('Error deleting entity type:', err);
      await SweetAlert.error('Delete Failed', errorMessage);
    } finally {
      setDeleting(null);
    }
  };

  const getRequirementNames = (entityTypeRequirements?: EntityType['requirements']) => {
    if (!entityTypeRequirements || entityTypeRequirements.length === 0) {
      return [];
    }
    return entityTypeRequirements.map(etr => {
      // If requirement is populated, use its displayName
      if (etr.requirement) {
        return etr.requirement.displayName;
      }
      // Otherwise, try to find it in the requirements list
      const req = requirements.find(r => r.id === etr.requirementId);
      return req ? req.displayName : etr.requirementId;
    });
  };

  if (loading) {
    return (
      <Flex minH="100vh" bg="gray.50">
        <AdminSidebar />
        <Box flex="1" ml="280px" display="flex" alignItems="center" justifyContent="center">
          <VStack gap="4">
            <Spinner size="xl" color="orange.500" />
            <Typography color="gray.600">Loading entity types...</Typography>
          </VStack>
        </Box>
      </Flex>
    );
  }
  return (
    <Flex minH="100vh" bg="gray.50">
      {/* Left Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <Box flex="1" ml="240px">
        {/* Header */}
        <Box bg="white" borderBottom="1px" borderColor="gray.200" py="6">
          <Container maxW="8xl">
            <Flex justify="space-between" align="center">
              <HStack gap="3" align="center">
                <IconWrapper><FiFileText size={24} color="#FF6B35" /></IconWrapper>
                <VStack align="start" gap="1">
                  <Typography as="h1" fontSize="2xl" fontWeight="bold" color="gray.800">
                    Entity Types
                  </Typography>
                  <Typography color="gray.600" fontSize="md">
                    Create and configure entity types for KYB applications
                  </Typography>
                </VStack>
              </HStack>
                     <Link href="/entity-types/create">
                       <Button
                         variant="primary"
                         size="md"
                       >
                         <IconWrapper><FiPlus size={16} /></IconWrapper>
                         New Entity Type
                       </Button>
                     </Link>
            </Flex>
          </Container>
        </Box>

        {/* Error Alert */}
        {error && (
          <Container maxW="8xl" py="4">
            <AlertBar
              variant="danger"
              title="Error!"
              description={error}
              icon={<IconWrapper><FiFileText size={20} /></IconWrapper>}
            />
          </Container>
        )}

        {/* Entity Types List */}
        <Container maxW="8xl" py="6">
          <VStack gap="4" align="stretch">
            {entityTypes.map((entity) => (
              <Box
                key={entity.id}
                bg="white"
                borderRadius="xl"
                border="1px"
                borderColor="gray.200"
                p="4"
                _hover={{ boxShadow: "md" }}
                transition="all 0.2s"
              >
                <Flex justify="space-between" align="start">
                  <VStack align="start" gap="3" flex="1">
                    {/* Title and Status */}
                    <HStack gap="3" align="center">
                      <Typography fontSize="lg" fontWeight="bold" color="gray.800">
                        {entity.displayName}
                      </Typography>
                      <Tag 
                        variant={entity.isActive ? 'success' : 'inactive'}
                      >
                        {entity.isActive ? 'Active' : 'Inactive'}
                      </Tag>
                    </HStack>

                    {/* Code */}
                    <Tag 
                      variant="info"
                    >
                      {entity.code}
                    </Tag>

                    {/* Description */}
                    <Typography color="gray.600" fontSize="md">
                      {entity.description}
                    </Typography>

                    {/* Requirements */}
                    {entity.requirements && entity.requirements.length > 0 && (
                      <VStack align="start" gap="2">
                        <Typography fontSize="sm" fontWeight="semibold" color="gray.700">
                          Required Documents ({entity.requirements.length}):
                        </Typography>
                        <HStack gap="2" wrap="wrap">
                          {getRequirementNames(entity.requirements).map((req, index) => (
                            <Tag
                              key={index}
                              variant="info"
                            >
                              {req}
                            </Tag>
                          ))}
                        </HStack>
                      </VStack>
                    )}
                  </VStack>

                  {/* Actions */}
                  <HStack gap="3">
                    <Link href={`/entity-types/edit/${entity.id}`}>
                      <Button
                        variant="secondary"
                        size="md"
                      >
                        <IconWrapper><FiEdit3 size={16} /></IconWrapper>
                        Edit
                      </Button>
                    </Link>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => handleDelete(entity.id)}
                      disabled={deleting === entity.id}
                    >
                      <IconWrapper><FiTrash2 size={16} /></IconWrapper>
                      {deleting === entity.id ? "Deleting..." : "Delete"}
                    </Button>
                  </HStack>
                </Flex>
              </Box>
            ))}
          </VStack>
        </Container>
      </Box>
    </Flex>
  );
}