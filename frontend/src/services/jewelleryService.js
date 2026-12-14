import api from './api'

export const storefrontApi = {
  async getSettings() {
    const { data } = await api.get('/settings')
    return data
  },

  async getCategories() {
    const { data } = await api.get('/categories')
    return data
  },

  async getProducts(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== '' && value !== null && value !== undefined
      )
    )
    const { data } = await api.get('/products', { params: cleanParams })
    return data
  },

  async getProduct(id) {
    const { data } = await api.get(`/products/${id}`)
    return data
  },

  async getGallery() {
    const { data } = await api.get('/gallery')
    return data
  },
}

export const adminApi = {
  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials)
    return data
  },

  async getMe() {
    const { data } = await api.get('/auth/me')
    return data
  },

  async updateProfile(payload) {
    const { data } = await api.put('/auth/me', payload)
    return data
  },

  async changePassword(payload) {
    const { data } = await api.put('/auth/me/password', payload)
    return data
  },

  async logout() {
    const { data } = await api.post('/auth/logout')
    return data
  },

  async uploadProfilePicture(file) {
    const formData = new FormData()
    formData.append('file', file)
    const { data } = await api.post('/auth/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  async removeProfilePicture() {
    const { data } = await api.delete('/auth/me/avatar')
    return data
  },

  async getDashboard() {
    const { data } = await api.get('/admin/dashboard')
    return data
  },

  async getAdminProducts(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== '' && value !== null && value !== undefined
      )
    )
    const { data } = await api.get('/admin/products', { params: cleanParams })
    return data
  },

  async getAdminProduct(id) {
    const { data } = await api.get(`/admin/products/${id}`)
    return data
  },

  async createProduct(payload) {
    const { data } = await api.post('/products', payload)
    return data
  },

  async updateProduct(id, payload) {
    const { data } = await api.put(`/products/${id}`, payload)
    return data
  },

  async deleteProduct(id) {
    const { data } = await api.delete(`/products/${id}`)
    return data
  },

  async reorderProductImages(productId, payload) {
    const { data } = await api.put(`/admin/products/${productId}/images/reorder`, payload)
    return data
  },

  async getAdminCategories() {
    const { data } = await api.get('/admin/categories')
    return data
  },

  async createCategory(payload) {
    const { data } = await api.post('/categories', payload)
    return data
  },

  async updateCategory(id, payload) {
    const { data } = await api.put(`/categories/${id}`, payload)
    return data
  },

  async deleteCategory(id) {
    const { data } = await api.delete(`/categories/${id}`)
    return data
  },

  async updateSettings(payload) {
    const { data } = await api.put('/settings', payload)
    return data
  },

  async uploadImage(file, { folder = 'products', productId = null, isPrimary = false } = {}) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', folder)
    if (productId !== null && productId !== undefined) {
      formData.append('product_id', String(productId))
    }
    formData.append('is_primary', String(Boolean(isPrimary)))

    const { data } = await api.post('/admin/images/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  async deleteProductImage(imageId) {
    const { data } = await api.delete(`/admin/images/${imageId}`)
    return data
  },

  async destroyUnattachedImage(publicId) {
    const { data } = await api.post('/admin/images/destroy', { public_id: publicId })
    return data
  },

  async lookupPostalCode(postalCode) {
    const { data } = await api.get(`/admin/postal-code/${encodeURIComponent(postalCode)}`)
    return data
  },

  async getAdminGallery() {
    const { data } = await api.get('/admin/gallery')
    return data
  },

  async getAdminGalleryItem(id) {
    const { data } = await api.get(`/admin/gallery/${id}`)
    return data
  },

  async createGalleryItem(payload) {
    const { data } = await api.post('/admin/gallery', payload)
    return data
  },

  async uploadGalleryMedia(file, { title = '', isActive = true } = {}) {
    const formData = new FormData()
    formData.append('file', file)
    if (title && title.trim()) {
      formData.append('title', title.trim())
    }
    formData.append('is_active', String(Boolean(isActive)))
    const { data } = await api.post('/admin/gallery/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  async updateGalleryItem(id, payload) {
    const { data } = await api.put(`/admin/gallery/${id}`, payload)
    return data
  },

  async reorderGallery(itemIds) {
    const { data } = await api.put('/admin/gallery/reorder', { item_ids: itemIds })
    return data
  },

  async deleteGalleryItem(id) {
    const { data } = await api.delete(`/admin/gallery/${id}`)
    return data
  },
}
