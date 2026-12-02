
import apiClient from './client'

export const productService = {
  async getProducts(filters = {}) {
    const params = {}

    if (filters.category) {
      params.category = filters.category
    }

    if (filters.brand) {
      params.brand = filters.brand
    }

    const response = await apiClient.get('/products/', { params })

    return response.data
  },

  async getProduct(id) {
    const response = await apiClient.get(`/products/${id}/`)

    return response.data
  },
}
