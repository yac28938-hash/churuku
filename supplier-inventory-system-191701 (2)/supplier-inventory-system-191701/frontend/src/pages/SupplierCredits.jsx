import React, { useState, useMemo } from 'react';
import {
  Box,
  Container,
  Heading,
  Text,
  VStack,
  HStack,
  Card,
  CardHeader,
  CardBody,
  SimpleGrid,
  FormControl,
  FormLabel,
  Select,
  Input,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  useToast,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Icon,
  InputGroup,
  InputLeftElement,
  Divider,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  Tooltip,
  IconButton,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  NumberIncrementStepper,
  NumberDecrementStepper,
  Alert,
  AlertIcon,
  AlertDescription,
} from '@chakra-ui/react';
import {
  SearchIcon,
  AddIcon,
  CheckCircleIcon,
  WarningIcon,
  DeleteIcon,
} from '@chakra-ui/icons';
import { MdAccountBalance, MdAttachMoney, MdWarning } from 'react-icons/md';
import useStore from '../store/store';
import { formatCurrency, isOverdue, getOverdueDays } from '../utils/calculations';

const SupplierCredits = () => {
  const { 
    supplierCredits, 
    suppliers, 
    addSupplierCredit, 
    repaySupplierCredit,
    deleteSupplierCredit 
  } = useStore();
  const toast = useToast();

  const [formData, setFormData] = useState({
    supplierId: '',
    amount: '',
    dueDate: '',
    remark: '',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { isOpen: isRepayModalOpen, onOpen: onRepayModalOpen, onClose: onRepayModalClose } = useDisclosure();
  const [selectedCredit, setSelectedCredit] = useState(null);
  const [repayAmount, setRepayAmount] = useState('');

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    if (!formData.supplierId || !formData.amount) {
      toast({
        title: '请填写必填项',
        description: '供应商和挂账金额为必填项',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    const amount = Number(formData.amount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: '金额无效',
        description: '请输入有效的挂账金额',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      const dueDate = formData.dueDate || (() => {
        const date = new Date();
        date.setDate(date.getDate() + 30);
        return date.toISOString().split('T')[0];
      })();

      addSupplierCredit({
        supplierId: formData.supplierId,
        amount: amount,
        dueDate: dueDate,
        remark: formData.remark,
      });

      toast({
        title: '新增成功',
        description: `已记录供应商挂账 ${formatCurrency(amount)}`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      setFormData({
        supplierId: '',
        amount: '',
        dueDate: '',
        remark: '',
      });
    } catch (error) {
      toast({
        title: '新增失败',
        description: error.message || '操作失败，请稍后重试',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleRepayClick = (credit) => {
    setSelectedCredit(credit);
    const remaining = Number(credit.amount) - Number(credit.paidAmount || 0);
    setRepayAmount(remaining > 0 ? remaining.toFixed(2) : '0');
    onRepayModalOpen();
  };

  const handleConfirmRepay = () => {
    if (!selectedCredit) return;

    const amount = Number(repayAmount);
    const remaining = Number(selectedCredit.amount) - Number(selectedCredit.paidAmount || 0);

    if (amount <= 0) {
      toast({
        title: '金额无效',
        description: '还款金额必须大于0',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (amount > remaining) {
      toast({
        title: '金额超限',
        description: `还款金额不能超过剩余欠款 (${formatCurrency(remaining)})`,
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      repaySupplierCredit(selectedCredit.id, amount);

      toast({
        title: '还款成功',
        description: `已记录还款 ${formatCurrency(amount)}`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      onRepayModalClose();
      setSelectedCredit(null);
      setRepayAmount('');
    } catch (error) {
      toast({
        title: '还款失败',
        description: error.message || '操作失败，请稍后重试',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleDelete = (creditId) => {
    try {
      deleteSupplierCredit(creditId);
      toast({
        title: '删除成功',
        description: '供应商挂账记录已删除',
        status: 'info',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: '删除失败',
        description: error.message,
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const filteredCredits = useMemo(() => {
    if (!supplierCredits) return [];
    
    return supplierCredits
      .filter(credit => {
        const supplier = suppliers?.find(s => s.id === credit.supplierId);
        const supplierName = supplier?.name || '';
        const searchMatch = 
          supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          credit.id.toLowerCase().includes(searchTerm.toLowerCase());

        if (!searchMatch) return false;

        const isRecordOverdue = credit.status !== 'cleared' && isOverdue(credit.dueDate);

        if (statusFilter === 'all') return true;
        if (statusFilter === 'cleared') return credit.status === 'cleared';
        if (statusFilter === 'pending') return credit.status !== 'cleared' && !isRecordOverdue;
        if (statusFilter === 'overdue') return isRecordOverdue;

        return true;
      })
      .map(credit => {
        const supplier = suppliers?.find(s => s.id === credit.supplierId);
        return {
          ...credit,
          supplierName: supplier?.name || '未知供应商',
          isOverdue: credit.status !== 'cleared' && isOverdue(credit.dueDate),
          overdueDays: credit.status !== 'cleared' ? getOverdueDays(credit.dueDate) : 0,
          paidAmount: credit.paidAmount || 0,
        };
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [supplierCredits, suppliers, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const total = (supplierCredits || []).reduce((acc, curr) => {
      const amt = Number(curr.amount || 0);
      if (curr.status !== 'cleared') {
        acc.pending += amt;
        if (isOverdue(curr.dueDate)) {
          acc.overdue += amt;
          acc.overdueCount += 1;
        }
      } else {
        acc.cleared += amt;
      }
      return acc;
    }, { pending: 0, overdue: 0, overdueCount: 0, cleared: 0 });
    return total;
  }, [supplierCredits]);

  const StatusBadge = ({ credit }) => {
    if (credit.status === 'cleared') {
      return <Badge colorScheme="green" px={2} py={1} borderRadius="full"><CheckCircleIcon mr={1}/>已结清</Badge>;
    }
    if (credit.status === 'partial') {
      return <Badge colorScheme="purple" px={2} py={1} borderRadius="full">部分还款</Badge>;
    }
    if (credit.isOverdue) {
      return <Badge colorScheme="red" px={2} py={1} borderRadius="full"><WarningIcon mr={1}/>逾期 {credit.overdueDays} 天</Badge>;
    }
    return <Badge colorScheme="orange" px={2} py={1} borderRadius="full">待还款</Badge>;
  };

  return (
    <Container maxW="container.xl" py={6}>
      <VStack spacing={6} align="stretch">
        <Box>
          <Heading size="lg" color="brand.800" mb={2}>供应商挂账管理</Heading>
          <Text color="gray.600">管理供应商挂账记录，追踪应付账款和还款情况</Text>
        </Box>

        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={5}>
          <Card borderTop="4px solid" borderColor="orange.400">
            <CardBody>
              <Stat>
                <StatLabel color="gray.500">应付总额 (未结清)</StatLabel>
                <HStack>
                  <Icon as={MdAccountBalance} w={6} h={6} color="orange.400" />
                  <StatNumber color="orange.600">{formatCurrency(stats.pending)}</StatNumber>
                </HStack>
                <StatHelpText>待还款金额</StatHelpText>
              </Stat>
            </CardBody>
          </Card>

          <Card borderTop="4px solid" borderColor="red.500">
            <CardBody>
              <Stat>
                <StatLabel color="gray.500">逾期应付</StatLabel>
                <HStack>
                  <Icon as={MdWarning} w={6} h={6} color="red.500" />
                  <StatNumber color="red.600">{formatCurrency(stats.overdue)}</StatNumber>
                </HStack>
                <StatHelpText>
                  共 {stats.overdueCount} 笔逾期单据
                </StatHelpText>
              </Stat>
            </CardBody>
          </Card>

          <Card borderTop="4px solid" borderColor="green.500">
            <CardBody>
              <Stat>
                <StatLabel color="gray.500">历史已还</StatLabel>
                <HStack>
                  <Icon as={MdAttachMoney} w={6} h={6} color="green.500" />
                  <StatNumber color="green.600">{formatCurrency(stats.cleared)}</StatNumber>
                </HStack>
                <StatHelpText>累计已结清金额</StatHelpText>
              </Stat>
            </CardBody>
          </Card>
        </SimpleGrid>

        <Card variant="outline">
          <CardHeader bg="brand.50" borderBottomWidth="1px" borderColor="brand.100">
            <Heading size="md" color="brand.700">新增供应商挂账</Heading>
          </CardHeader>
          <CardBody>
            <VStack spacing={4} align="stretch">
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                <FormControl isRequired>
                  <FormLabel color="brand.700">选择供应商</FormLabel>
                  <Select
                    placeholder="请选择供应商"
                    value={formData.supplierId}
                    onChange={(e) => handleInputChange('supplierId', e.target.value)}
                  >
                    {(suppliers || []).map(supplier => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </Select>
                </FormControl>

                <FormControl isRequired>
                  <FormLabel color="brand.700">挂账金额</FormLabel>
                  <Input
                    type="number"
                    placeholder="请输入金额"
                    value={formData.amount}
                    onChange={(e) => handleInputChange('amount', e.target.value)}
                    min={0}
                    step={0.01}
                  />
                </FormControl>

                <FormControl>
                  <FormLabel color="brand.700">到期日</FormLabel>
                  <Input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => handleInputChange('dueDate', e.target.value)}
                  />
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    默认为30天后
                  </Text>
                </FormControl>

                <FormControl>
                  <FormLabel color="brand.700">备注</FormLabel>
                  <Input
                    placeholder="可填写挂账原因或备注"
                    value={formData.remark}
                    onChange={(e) => handleInputChange('remark', e.target.value)}
                  />
                </FormControl>
              </SimpleGrid>

              <Divider />

              <HStack justify="flex-end" spacing={4}>
                <Button
                  variant="ghost"
                  onClick={() => setFormData({
                    supplierId: '',
                    amount: '',
                    dueDate: '',
                    remark: '',
                  })}
                >
                  重置
                </Button>
                <Button
                  leftIcon={<AddIcon />}
                  colorScheme="brand"
                  onClick={handleSubmit}
                  isDisabled={!formData.supplierId || !formData.amount}
                >
                  确认新增
                </Button>
              </HStack>
            </VStack>
          </CardBody>
        </Card>

        <Card>
          <CardBody py={4}>
            <HStack spacing={4} wrap="wrap">
              <InputGroup maxW="300px">
                <InputLeftElement pointerEvents="none" children={<SearchIcon color="gray.300" />} />
                <Input
                  placeholder="搜索供应商或单号..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>

              <Select
                maxW="200px"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">全部状态</option>
                <option value="pending">待还款 (正常)</option>
                <option value="overdue">已逾期</option>
                <option value="cleared">已结清</option>
              </Select>
            </HStack>
          </CardBody>
        </Card>

        <Card overflow="hidden">
          <Box overflowX="auto">
            <Table variant="simple" size="md">
              <Thead bg="brand.50">
                <Tr>
                  <Th>挂账单号</Th>
                  <Th>供应商名称</Th>
                  <Th isNumeric>挂账金额</Th>
                  <Th isNumeric>已还金额</Th>
                  <Th isNumeric>剩余欠款</Th>
                  <Th>到期日</Th>
                  <Th>状态</Th>
                  <Th>操作</Th>
                </Tr>
              </Thead>
              <Tbody>
                {filteredCredits.length > 0 ? (
                  filteredCredits.map((credit) => {
                    const remaining = Number(credit.amount) - Number(credit.paidAmount || 0);
                    return (
                      <Tr key={credit.id}>
                        <Td fontWeight="medium" fontSize="sm">{credit.id}</Td>
                        <Td>
                          <VStack align="start" spacing={0}>
                            <Text fontWeight="bold" color="brand.700">{credit.supplierName}</Text>
                            <Text fontSize="xs" color="gray.500">ID: {credit.supplierId}</Text>
                          </VStack>
                        </Td>
                        <Td isNumeric>{formatCurrency(credit.amount)}</Td>
                        <Td isNumeric color="green.600">{formatCurrency(credit.paidAmount)}</Td>
                        <Td isNumeric fontWeight="bold" color="brand.700">{formatCurrency(remaining)}</Td>
                        <Td fontSize="sm">
                          <Text color={credit.isOverdue ? "red.500" : "inherit"} fontWeight={credit.isOverdue ? "bold" : "normal"}>
                            {credit.dueDate}
                          </Text>
                        </Td>
                        <Td>
                          <StatusBadge credit={credit} />
                        </Td>
                        <Td>
                          <HStack spacing={2}>
                            {credit.status !== 'cleared' && (
                              <Tooltip label="还款" placement="top">
                                <Button
                                  size="sm"
                                  colorScheme="green"
                                  leftIcon={<CheckCircleIcon />}
                                  onClick={() => handleRepayClick(credit)}
                                >
                                  还款
                                </Button>
                              </Tooltip>
                            )}
                            <Tooltip label="删除" placement="top">
                              <IconButton
                                icon={<DeleteIcon />}
                                size="sm"
                                variant="ghost"
                                colorScheme="red"
                                onClick={() => handleDelete(credit.id)}
                                aria-label="删除记录"
                              />
                            </Tooltip>
                          </HStack>
                        </Td>
                      </Tr>
                    );
                  })
                ) : (
                  <Tr>
                    <Td colSpan={8} textAlign="center" py={10} color="gray.500">
                      暂无符合条件的挂账记录
                    </Td>
                  </Tr>
                )}
              </Tbody>
            </Table>
          </Box>
        </Card>

        <Box id="supplier-credits-slot-footer" />
      </VStack>

      <Modal isOpen={isRepayModalOpen} onClose={onRepayModalClose} isCentered size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader color="brand.700">供应商还款操作</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {selectedCredit && (
              <VStack spacing={5} align="stretch">
                <Box bg="brand.50" p={4} borderRadius="md" border="1px dashed" borderColor="brand.200">
                  <SimpleGrid columns={2} spacing={3}>
                    <VStack align="start" spacing={0}>
                      <Text fontSize="xs" color="gray.500">单据编号</Text>
                      <Text fontWeight="medium">{selectedCredit.id}</Text>
                    </VStack>
                    <VStack align="start" spacing={0}>
                      <Text fontSize="xs" color="gray.500">供应商名称</Text>
                      <Text fontWeight="medium">{selectedCredit.supplierName}</Text>
                    </VStack>
                    <VStack align="start" spacing={0}>
                      <Text fontSize="xs" color="gray.500">挂账总额</Text>
                      <Text fontWeight="medium">{formatCurrency(selectedCredit.amount)}</Text>
                    </VStack>
                    <VStack align="start" spacing={0}>
                      <Text fontSize="xs" color="gray.500">已还金额</Text>
                      <Text fontWeight="medium" color="green.600">{formatCurrency(selectedCredit.paidAmount)}</Text>
                    </VStack>
                  </SimpleGrid>
                  <Divider my={3} borderColor="brand.200" />
                  <HStack justify="space-between">
                    <Text color="brand.700" fontWeight="bold">当前剩余应付</Text>
                    <Text fontSize="xl" fontWeight="bold" color="orange.600">
                      {formatCurrency(Number(selectedCredit.amount) - Number(selectedCredit.paidAmount || 0))}
                    </Text>
                  </HStack>
                </Box>

                <FormControl isRequired>
                  <FormLabel color="brand.700">本次还款金额</FormLabel>
                  <NumberInput
                    value={repayAmount}
                    onChange={(val) => setRepayAmount(val)}
                    min={0}
                    max={Number(selectedCredit.amount) - Number(selectedCredit.paidAmount || 0)}
                    precision={2}
                    step={100}
                  >
                    <NumberInputField placeholder="请输入金额" fontSize="lg" fontWeight="bold" />
                    <NumberInputStepper>
                      <NumberIncrementStepper />
                      <NumberDecrementStepper />
                    </NumberInputStepper>
                  </NumberInput>
                  <Text fontSize="xs" color="gray.500" mt={2}>
                    输入金额将更新此挂账单的还款状态
                  </Text>
                </FormControl>

                {selectedCredit.isOverdue && (
                  <Alert status="warning" borderRadius="md">
                    <AlertIcon />
                    <AlertDescription>
                      此单据已逾期 {selectedCredit.overdueDays} 天，请尽快处理！
                    </AlertDescription>
                  </Alert>
                )}
              </VStack>
            )}
          </ModalBody>

          <ModalFooter bg="gray.50" borderRadius="0 0 0.375rem 0.375rem">
            <Button variant="ghost" mr={3} onClick={onRepayModalClose}>取消</Button>
            <Button colorScheme="green" onClick={handleConfirmRepay} leftIcon={<CheckCircleIcon />}>
              确认还款
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Container>
  );
};

export default SupplierCredits;