import React, { useState, useMemo } from 'react';
import {
  Box,
  Heading,
  Text,
  Button,
  HStack,
  VStack,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  Input,
  Select,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  useToast,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
  SimpleGrid,
  Card,
  CardBody,
  InputGroup,
  InputLeftElement,
  Divider,
  FormControl,
  FormLabel,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  NumberIncrementStepper,
  NumberDecrementStepper,
  Tooltip,
  Textarea,
} from '@chakra-ui/react';
import { 
  SearchIcon, 
  CheckCircleIcon, 
  TimeIcon, 
  WarningTwoIcon,
  AddIcon,
  EditIcon
} from '@chakra-ui/icons';
import useStore from '../store/store';
import { formatCurrency, isOverdue, getOverdueDays } from '../utils/calculations';

const AccountsReceivable = () => {
  const { arRecords, customers, receiveArPayment, addArRecord } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // 收款弹窗控制
  const { isOpen: isSettleOpen, onOpen: onSettleOpen, onClose: onSettleClose } = useDisclosure();
  // 新增应收款弹窗控制
  const { isOpen: isAddOpen, onOpen: onAddOpen, onClose: onAddClose } = useDisclosure();

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  
  // 新增应收款表单数据
  const [newArData, setNewArData] = useState({
    customerId: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    dueDate: '',
    remark: ''
  });

  const toast = useToast();

  const filteredData = useMemo(() => {
    if (!arRecords) return [];
    
    return arRecords.filter(record => {
      const customer = customers.find(c => c.id === record.customerId);
      const customerName = customer ? customer.name : '未知客户';
      const searchMatch = 
        record.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customerName.toLowerCase().includes(searchTerm.toLowerCase());
        
      if (!searchMatch) return false;

      const isRecordOverdue = record.status !== 'cleared' && isOverdue(record.dueDate);

      if (statusFilter === 'all') return true;
      if (statusFilter === 'cleared') return record.status === 'cleared';
      if (statusFilter === 'pending') return record.status !== 'cleared' && !isRecordOverdue;
      if (statusFilter === 'overdue') return isRecordOverdue;
      
      return true;
    }).map(record => {
        const customer = customers.find(c => c.id === record.customerId);
        return {
            ...record,
            customerName: customer ? customer.name : record.customerId,
            isOverdue: record.status !== 'cleared' && isOverdue(record.dueDate),
            overdueDays: record.status !== 'cleared' ? getOverdueDays(record.dueDate) : 0,
            paidAmount: record.paidAmount || 0,
        };
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [arRecords, customers, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const total = (arRecords || []).reduce((acc, curr) => {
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
  }, [arRecords]);

  const handleOpenSettle = (record) => {
    setSelectedRecord(record);
    const remaining = Number(record.amount || 0) - Number(record.paidAmount || 0);
    setPaymentAmount(remaining > 0 ? remaining : 0);
    onSettleOpen();
  };

  const handleConfirmSettle = () => {
    if (!selectedRecord) return;
    
    const amount = Number(paymentAmount);
    const remaining = Number(selectedRecord.amount || 0) - Number(selectedRecord.paidAmount || 0);

    if (amount <= 0) {
      toast({ title: '金额无效', description: '收款金额必须大于0', status: 'warning' });
      return;
    }
    if (amount > remaining) {
      toast({ title: '金额超限', description: '收款金额不能超过剩余欠款', status: 'warning' });
      return;
    }

    try {
        if (receiveArPayment) {
            receiveArPayment(selectedRecord.id, amount);
            toast({
                title: '收款成功',
                description: `已成功记录收款 ${formatCurrency(amount)}`,
                status: 'success',
                duration: 3000,
                isClosable: true,
            });
            onSettleClose();
        } else {
            toast({
                title: '功能未就绪',
                description: '当前系统版本暂不支持部分收款，请联系管理员升级 Store',
                status: 'warning',
            });
        }
    } catch (error) {
        toast({
            title: '操作失败',
            description: error.message || '收款操作未能完成，请稍后重试',
            status: 'error',
            duration: 3000,
            isClosable: true,
        });
    }
  };

  const handleNewArChange = (field, value) => {
    setNewArData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddArSubmit = () => {
    if (!newArData.customerId) {
        toast({ title: '请选择客户', status: 'warning', duration: 3000 });
        return;
    }
    if (!newArData.amount || Number(newArData.amount) <= 0) {
        toast({ title: '请输入有效金额', status: 'warning', duration: 3000 });
        return;
    }

    try {
        if (addArRecord) {
            addArRecord({
                customerId: newArData.customerId,
                amount: newArData.amount,
                date: newArData.date,
                dueDate: newArData.dueDate || undefined,
                remark: newArData.remark
            });
            toast({ title: '新增成功', description: '已添加应收款记录', status: 'success', duration: 3000 });
            onAddClose();
            // 重置表单
            setNewArData({
                customerId: '',
                amount: '',
                date: new Date().toISOString().split('T')[0],
                dueDate: '',
                remark: ''
            });
        } else {
            toast({ title: '功能错误', description: 'addArRecord 方法未定义', status: 'error' });
        }
    } catch (error) {
        toast({ title: '操作失败', description: error.message, status: 'error', duration: 3000 });
    }
  };

  const StatusBadge = ({ record }) => {
    if (record.status === 'cleared') {
      return <Badge colorScheme="green" px={2} py={1} borderRadius="full"><CheckCircleIcon mr={1}/>已结清</Badge>;
    }
    if (record.status === 'partial') {
        return <Badge colorScheme="purple" px={2} py={1} borderRadius="full"><TimeIcon mr={1}/>部分还款</Badge>;
    }
    if (record.isOverdue) {
      return <Badge colorScheme="red" px={2} py={1} borderRadius="full"><WarningTwoIcon mr={1}/>逾期 {record.overdueDays} 天</Badge>;
    }
    return <Badge colorScheme="orange" px={2} py={1} borderRadius="full"><TimeIcon mr={1}/>待结清</Badge>;
  };

  return (
    <Box p={6}>
      <VStack spacing={6} align="stretch">
        <HStack justify="space-between" wrap="wrap" spacing={4}>
          <Box>
            <Heading size="lg" color="brand.800">挂账与应收管理</Heading>
            <Text color="gray.600" mt={1}>监控客户应收账款，管理账期与回款</Text>
          </Box>
          <HStack>
            <Button 
                leftIcon={<EditIcon />} 
                colorScheme="brand" 
                variant="solid" 
                onClick={onAddOpen}
            >
                新增应收款
            </Button>
            <Button 
                leftIcon={<AddIcon />} 
                colorScheme="accent" 
                variant="outline" 
                onClick={() => toast({ title: '开发中', description: '批量收款功能即将上线', status: 'info' })}
            >
                批量收款
            </Button>
          </HStack>
        </HStack>

        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={5}>
            <Card borderTop="4px solid" borderColor="orange.400">
                <CardBody>
                    <Stat>
                        <StatLabel color="gray.500">待收总额 (未结清)</StatLabel>
                        <StatNumber color="orange.600">{formatCurrency(stats.pending)}</StatNumber>
                        <StatHelpText>
                             包含正常账期内款项
                        </StatHelpText>
                    </Stat>
                </CardBody>
            </Card>
            <Card borderTop="4px solid" borderColor="red.500">
                <CardBody>
                    <Stat>
                        <StatLabel color="gray.500">逾期金额</StatLabel>
                        <StatNumber color="red.600">{formatCurrency(stats.overdue)}</StatNumber>
                        <StatHelpText>
                            <StatArrow type="increase" />
                            共 {stats.overdueCount} 笔逾期单据
                        </StatHelpText>
                    </Stat>
                </CardBody>
            </Card>
            <Card borderTop="4px solid" borderColor="green.500">
                <CardBody>
                    <Stat>
                        <StatLabel color="gray.500">历史已收回</StatLabel>
                        <StatNumber color="green.600">{formatCurrency(stats.cleared)}</StatNumber>
                        <StatHelpText>累计已结清金额</StatHelpText>
                    </Stat>
                </CardBody>
            </Card>
        </SimpleGrid>

        <Card>
            <CardBody py={4}>
                <HStack spacing={4} wrap="wrap">
                    <InputGroup maxW="300px">
                        <InputLeftElement pointerEvents="none" children={<SearchIcon color="gray.300" />} />
                        <Input 
                            placeholder="搜索客户名或单号..." 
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
                        <option value="pending">待结清 (正常)</option>
                        <option value="overdue">已逾期</option>
                        <option value="cleared">已结清</option>
                    </Select>
                </HStack>
            </CardBody>
        </Card>

        <Card overflow="hidden">
            <Table variant="simple" size="md">
                <Thead bg="brand.50">
                    <Tr>
                        <Th>挂账单号</Th>
                        <Th>客户名称</Th>
                        <Th isNumeric>挂账金额</Th>
                        <Th isNumeric>已收金额</Th>
                        <Th isNumeric>剩余欠款</Th>
                        <Th>到期日</Th>
                        <Th>状态</Th>
                        <Th>操作</Th>
                    </Tr>
                </Thead>
                <Tbody>
                    {filteredData.length > 0 ? (
                        filteredData.map((record) => {
                            const remaining = Number(record.amount) - Number(record.paidAmount || 0);
                            return (
                                <Tr key={record.id}>
                                    <Td fontWeight="medium" fontSize="sm">{record.id}</Td>
                                    <Td>
                                        <VStack align="start" spacing={0}>
                                            <Text fontWeight="bold" color="brand.700">{record.customerName}</Text>
                                            <Text fontSize="xs" color="gray.500">ID: {record.customerId}</Text>
                                        </VStack>
                                    </Td>
                                    <Td isNumeric>{formatCurrency(record.amount)}</Td>
                                    <Td isNumeric color="green.600">{formatCurrency(record.paidAmount)}</Td>
                                    <Td isNumeric fontWeight="bold" color="brand.700">{formatCurrency(remaining)}</Td>
                                    <Td fontSize="sm">
                                        <Text color={record.isOverdue ? "red.500" : "inherit"} fontWeight={record.isOverdue ? "bold" : "normal"}>
                                            {record.dueDate}
                                        </Text>
                                    </Td>
                                    <Td>
                                        <StatusBadge record={record} />
                                    </Td>
                                    <Td>
                                        {record.status !== 'cleared' && (
                                            <Tooltip label="点击录入回款" placement="top">
                                                <Button 
                                                    size="sm" 
                                                    colorScheme="brand" 
                                                    leftIcon={<CheckCircleIcon />}
                                                    onClick={() => handleOpenSettle(record)}
                                                >
                                                    收欠款
                                                </Button>
                                            </Tooltip>
                                        )}
                                        {record.status === 'cleared' && (
                                            <Text fontSize="xs" color="gray.400">已归档</Text>
                                        )}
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
        </Card>

        <Box id="ar-slot-footer" />
      </VStack>

      {/* 收款弹窗 */}
      <Modal isOpen={isSettleOpen} onClose={onSettleClose} isCentered size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader color="brand.700">录入收款信息</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {selectedRecord && (
                <VStack spacing={5} align="stretch">
                    <Box bg="brand.50" p={4} borderRadius="md" border="1px dashed" borderColor="brand.200">
                        <SimpleGrid columns={2} spacing={3}>
                            <VStack align="start" spacing={0}>
                                <Text fontSize="xs" color="gray.500">单据编号</Text>
                                <Text fontWeight="medium">{selectedRecord.id}</Text>
                            </VStack>
                            <VStack align="start" spacing={0}>
                                <Text fontSize="xs" color="gray.500">客户名称</Text>
                                <Text fontWeight="medium">{selectedRecord.customerName}</Text>
                            </VStack>
                            <VStack align="start" spacing={0}>
                                <Text fontSize="xs" color="gray.500">挂账总额</Text>
                                <Text fontWeight="medium">{formatCurrency(selectedRecord.amount)}</Text>
                            </VStack>
                             <VStack align="start" spacing={0}>
                                <Text fontSize="xs" color="gray.500">已收金额</Text>
                                <Text fontWeight="medium" color="green.600">{formatCurrency(selectedRecord.paidAmount)}</Text>
                            </VStack>
                        </SimpleGrid>
                        <Divider my={3} borderColor="brand.200" />
                        <HStack justify="space-between">
                            <Text color="brand.700" fontWeight="bold">当前剩余欠款</Text>
                            <Text fontSize="xl" fontWeight="bold" color="red.500">
                                {formatCurrency(Number(selectedRecord.amount) - Number(selectedRecord.paidAmount || 0))}
                            </Text>
                        </HStack>
                    </Box>

                    <FormControl isRequired>
                        <FormLabel color="brand.700">本次收款金额</FormLabel>
                        <NumberInput 
                            value={paymentAmount} 
                            onChange={(val) => setPaymentAmount(val)}
                            min={0}
                            max={Number(selectedRecord.amount) - Number(selectedRecord.paidAmount || 0)}
                            precision={2}
                            step={100}
                        >
                            <NumberInputField placeholder="请输入金额" fontSize="lg" fontWeight="bold" />
                            <NumberInputStepper>
                                <NumberIncrementStepper />
                                <NumberDecrementStepper />
                            </NumberInputStepper>
                        </NumberInput>
                        <FormLabel fontSize="xs" color="gray.500" mt={2}>
                            输入金额将从客户挂账余额中扣除，并更新此单据状态。
                        </FormLabel>
                    </FormControl>
                </VStack>
            )}
          </ModalBody>

          <ModalFooter bg="gray.50" borderRadius="0 0 0.375rem 0.375rem">
            <Button variant="ghost" mr={3} onClick={onSettleClose}>取消</Button>
            <Button colorScheme="brand" onClick={handleConfirmSettle} leftIcon={<CheckCircleIcon />}>
              确认收款
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* 新增应收款弹窗 */}
      <Modal isOpen={isAddOpen} onClose={onAddClose} isCentered size="md">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader color="brand.700">新增应收账款</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4} align="stretch">
                <FormControl isRequired>
                    <FormLabel color="brand.700">选择客户</FormLabel>
                    <Select 
                        placeholder="请选择客户" 
                        value={newArData.customerId}
                        onChange={(e) => handleNewArChange('customerId', e.target.value)}
                    >
                        {(customers || []).map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </Select>
                </FormControl>

                <FormControl isRequired>
                    <FormLabel color="brand.700">应收金额</FormLabel>
                    <Input 
                        type="number" 
                        placeholder="请输入金额" 
                        value={newArData.amount}
                        onChange={(e) => handleNewArChange('amount', e.target.value)}
                    />
                </FormControl>

                <SimpleGrid columns={2} spacing={4}>
                    <FormControl>
                        <FormLabel color="brand.700">账单日期</FormLabel>
                        <Input 
                            type="date" 
                            value={newArData.date}
                            onChange={(e) => handleNewArChange('date', e.target.value)}
                        />
                    </FormControl>
                    <FormControl>
                        <FormLabel color="brand.700">到期日 (可选)</FormLabel>
                        <Input 
                            type="date" 
                            value={newArData.dueDate}
                            onChange={(e) => handleNewArChange('dueDate', e.target.value)}
                        />
                    </FormControl>
                </SimpleGrid>

                <FormControl>
                    <FormLabel color="brand.700">备注</FormLabel>
                    <Textarea 
                        placeholder="例如：技术服务费、运费补差等" 
                        value={newArData.remark}
                        onChange={(e) => handleNewArChange('remark', e.target.value)}
                    />
                </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter bg="gray.50" borderRadius="0 0 0.375rem 0.375rem">
            <Button variant="ghost" mr={3} onClick={onAddClose}>取消</Button>
            <Button colorScheme="brand" onClick={handleAddArSubmit} leftIcon={<AddIcon />}>
              确认添加
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default AccountsReceivable;