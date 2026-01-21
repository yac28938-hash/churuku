import React, { useState } from 'react';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  Input,
  VStack,
  Text,
  useToast,
} from '@chakra-ui/react';
import { AddIcon } from '@chakra-ui/icons';
import useStore from '../store/store';

/**
 * 客户添加弹窗组件
 * 用于在业务流程中快速新增客户信息
 */
const AddCustomerModal = ({ isOpen, onClose }) => {
  const { addCustomer } = useStore();
  const toast = useToast();

  const initialState = {
    name: '',
    contact: '',
    creditLimit: '10000',
  };

  const [formData, setFormData] = useState(initialState);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      toast({
        title: '请填写客户名称',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      const customerData = {
        name: formData.name.trim(),
        contact: formData.contact.trim() || '',
        creditLimit: Number(formData.creditLimit) || 10000,
      };
      
      addCustomer(customerData);
      
      toast({
        title: '新增成功',
        description: `客户 ${customerData.name} 已添加`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      
      setFormData(initialState);
      onClose();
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

  const handleClose = () => {
    setFormData(initialState);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} isCentered motionPreset="slideInBottom">
      <ModalOverlay />
      <ModalContent borderRadius="lg" overflow="hidden">
        <ModalHeader bg="brand.50" color="brand.700" borderBottomWidth="1px" borderColor="brand.100">
          新增客户
        </ModalHeader>
        <ModalCloseButton />
        
        <ModalBody py={6}>
          <VStack spacing={4} align="stretch">
            <FormControl isRequired>
              <FormLabel color="brand.700" fontWeight="medium">客户名称</FormLabel>
              <Input
                placeholder="请输入客户名称"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                focusBorderColor="brand.400"
              />
            </FormControl>

            <FormControl>
              <FormLabel color="brand.700" fontWeight="medium">联系方式</FormLabel>
              <Input
                placeholder="请输入联系人或电话（可选）"
                value={formData.contact}
                onChange={(e) => handleInputChange('contact', e.target.value)}
                focusBorderColor="brand.400"
              />
            </FormControl>

            <FormControl>
              <FormLabel color="brand.700" fontWeight="medium">信用额度</FormLabel>
              <Input
                type="number"
                placeholder="请输入挂账信用额度"
                value={formData.creditLimit}
                onChange={(e) => handleInputChange('creditLimit', e.target.value)}
                min={0}
                step={1000}
                focusBorderColor="brand.400"
              />
              <Text fontSize="xs" color="gray.500" mt={1}>
                默认额度: ¥10,000，用于控制挂账风险
              </Text>
            </FormControl>
          </VStack>
        </ModalBody>

        <ModalFooter bg="gray.50" borderTopWidth="1px" borderColor="gray.100">
          <Button variant="ghost" mr={3} onClick={handleClose}>
            取消
          </Button>
          <Button
            colorScheme="accent"
            leftIcon={<AddIcon />}
            onClick={handleSubmit}
            _hover={{ bg: 'accent.600', transform: 'translateY(-1px)' }}
          >
            确认添加
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default AddCustomerModal;