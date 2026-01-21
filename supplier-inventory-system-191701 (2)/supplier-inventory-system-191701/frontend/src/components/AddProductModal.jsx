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
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  NumberIncrementStepper,
  NumberDecrementStepper,
} from '@chakra-ui/react';
import { AddIcon } from '@chakra-ui/icons';
import useStore from '../store/store';

/**
 * 商品添加弹窗组件
 * 用于在入库等业务流程中快速新增商品基础信息
 */
const AddProductModal = ({ isOpen, onClose }) => {
  const { addProduct } = useStore();
  const toast = useToast();

  const initialState = {
    name: '',
    category: '',
    spec: '',
    costPrice: '',
    salePrice: '',
    safeStock: '10',
  };

  const [formData, setFormData] = useState(initialState);

  const handleInputChange = (field, value) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value };
      
      if (field === 'costPrice' && value && !prev.salePrice) {
        const cost = parseFloat(value);
        if (!isNaN(cost)) {
          newData.salePrice = (cost * 1.2).toFixed(2);
        }
      }
      return newData;
    });
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      toast({
        title: '请填写商品名称',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!formData.category.trim()) {
      toast({
        title: '请填写商品分类',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    const cost = parseFloat(formData.costPrice);
    if (isNaN(cost) || cost < 0) {
      toast({
        title: '无效的成本价',
        description: '请输入大于或等于0的数值',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      const productData = {
        name: formData.name.trim(),
        category: formData.category.trim(),
        spec: formData.spec.trim(),
        costPrice: cost,
        salePrice: parseFloat(formData.salePrice) || (cost * 1.2),
        safeStock: parseInt(formData.safeStock) || 10,
        stock: 0,
      };
      
      addProduct(productData);
      
      toast({
        title: '新增成功',
        description: `商品 ${productData.name} 已添加至库`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      
      handleClose();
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
          新增商品
        </ModalHeader>
        <ModalCloseButton />
        
        <ModalBody py={6}>
          <VStack spacing={4} align="stretch">
            <FormControl isRequired>
              <FormLabel color="brand.700" fontWeight="medium">商品名称</FormLabel>
              <Input
                placeholder="请输入商品名称"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                focusBorderColor="teal.400"
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel color="brand.700" fontWeight="medium">商品分类</FormLabel>
              <Input
                placeholder="例如：电子配件、办公用品"
                value={formData.category}
                onChange={(e) => handleInputChange('category', e.target.value)}
                focusBorderColor="teal.400"
              />
            </FormControl>

            <FormControl>
              <FormLabel color="brand.700" fontWeight="medium">规格型号</FormLabel>
              <Input
                placeholder="例如：黑色 / 500g / XL"
                value={formData.spec}
                onChange={(e) => handleInputChange('spec', e.target.value)}
                focusBorderColor="teal.400"
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel color="brand.700" fontWeight="medium">参考成本价 (进货价)</FormLabel>
              <NumberInput
                min={0}
                precision={2}
                value={formData.costPrice}
                onChange={(val) => handleInputChange('costPrice', val)}
                focusBorderColor="teal.400"
              >
                <NumberInputField placeholder="0.00" />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </FormControl>

            <FormControl>
              <FormLabel color="brand.700" fontWeight="medium">建议销售价</FormLabel>
              <NumberInput
                min={0}
                precision={2}
                value={formData.salePrice}
                onChange={(val) => handleInputChange('salePrice', val)}
                focusBorderColor="teal.400"
              >
                <NumberInputField placeholder="0.00" />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
              <Text fontSize="xs" color="gray.500" mt={1}>
                默认为成本价的 120%
              </Text>
            </FormControl>

            <FormControl>
              <FormLabel color="brand.700" fontWeight="medium">安全库存预警线</FormLabel>
              <NumberInput
                min={0}
                value={formData.safeStock}
                onChange={(val) => handleInputChange('safeStock', val)}
                focusBorderColor="teal.400"
              >
                <NumberInputField placeholder="10" />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </FormControl>
          </VStack>
        </ModalBody>

        <ModalFooter bg="gray.50" borderTopWidth="1px" borderColor="gray.100">
          <Button variant="ghost" mr={3} onClick={handleClose}>
            取消
          </Button>
          <Button
            colorScheme="teal"
            leftIcon={<AddIcon />}
            onClick={handleSubmit}
            _hover={{ bg: 'teal.600', transform: 'translateY(-1px)' }}
          >
            确认添加
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default AddProductModal;