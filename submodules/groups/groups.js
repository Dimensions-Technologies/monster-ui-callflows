define(function(require) {
	var $ = require('jquery'),
		_ = require('lodash'),
		monster = require('monster'),
		hideAdd = false,
		miscSettings = {};

	var app = {
		requests: {},

		subscribe: {
			'callflows.fetchActions': 'groupsDefineActions',
			'callflows.groups.edit': '_groupsEdit',
			'callflows.groups.submoduleButtons': 'groupsSubmoduleButtons'
		},

		groupsRender: function(data, target, callbacks) {
			var self = this,
				groups_html = $(self.getTemplate({
					name: 'edit',
					data: {
						...data,
						hideAdd: hideAdd,
						miscSettings: miscSettings
					},
					submodule: 'groups'
				})),
				groupForm = groups_html.find('#group-form');

			monster.ui.validate(groupForm, {
				rules: {
					'name': {
						required: true
					}
				}
			});

			self.winkstartTabs(groups_html);

			$('#tab_users > .rows', groups_html).sortable({
				handle: '.column.first'
			});

			self.groupsRenderEndpointList(data, groups_html);

			// after rendering the rows apply odd/even classes
			self.groupsRenderTable(groups_html);

			$('#tab_users > .rows', groups_html).sortable({
				handle: '.column.first',
				update: function(event, ui) {
					// reapply odd/even classes after sorting
					self.groupsRenderTable(groups_html);
				}
			});
			
			$('.group-save', groups_html).click(function(ev) {
				saveButtonEvents(ev);
			});

			if (miscSettings.callflowButtonsWithinHeader) {
				$('#submodule-buttons-container .save')
					.off('click.groupSave')
					.on('click.groupSave', function(ev) {
						saveButtonEvents(ev);
					});
			}

			// add search to dropdown
			groups_html.find('#select_user_id').chosen({
				width: '404px',
				disable_search_threshold: 0,
				search_contains: true
			})

			// add search to dropdown
			groups_html.find('#select_device_id').chosen({
				width: '404px',
				disable_search_threshold: 0,
				search_contains: true
			})

			function saveButtonEvents(ev) {
				ev.preventDefault();

				var $this = $(this);

				if (!$this.hasClass('disabled')) {
					$this.addClass('disabled');

					if (monster.ui.valid(groupForm)) {
						var form_data = monster.ui.getFormData('group-form');
						self.groupsCleanFormData(form_data, data.field_data);

						form_data.endpoints = {};

						$('.rows .row:not(#row_no_data)', groups_html).each(function(k, v) {
							form_data.endpoints[$(v).data('id')] = {
								type: $(v).data('type'),
								weight: k + 1
							};
						});

						delete data.data.resources;
						delete data.data.endpoints;

						self.groupsSave(form_data, data, callbacks.save_success);
					} else {
						$this.removeClass('disabled');
						monster.ui.alert(self.i18n.active().callflows.groups.there_were_errors_on_the_form);
					}
				}
			};

			$('.group-delete', groups_html).click(function(ev) {
				deleteButtonEvents(ev);
			});

			if (miscSettings.callflowButtonsWithinHeader) {
				$('#submodule-buttons-container .delete')
					.off('click.groupDelete')
					.on('click.groupDelete', function(ev) {
						deleteButtonEvents(ev);
					});
			}

			function deleteButtonEvents(ev) {
				ev.preventDefault();

				monster.ui.confirm(self.i18n.active().callflows.groups.are_you_sure_you_want_to_delete, function() {
					self.groupsDelete(data, callbacks.delete_success);
				});
			};

			var add_user = function() {
					var $user = $('#select_user_id', groups_html);

					if ($user.val() !== 'null') {
						var user_id = $user.val();

						$.each(data.field_data.users, function(k, v) {
							if (user_id === v.id) {
								var user_data = {
									endpoint_id: user_id,
									endpoint_type: 'user',
									endpoint_name: v.first_name + ' ' + v.last_name
								};

								data.data.endpoints.push(user_data);

								data.data.endpoints.sort(function(a, b) {
									return a.endpoint_name.toLowerCase() > b.endpoint_name.toLowerCase();
								});

								self.groupsRenderEndpointList(data, groups_html);
								//$user.val('empty_option_user');
								$user.val('null').trigger("chosen:updated");
							}
						});
					}
				},
				add_device = function() {
					var $device = $('#select_device_id', groups_html);

					if ($device.val() !== 'null') {
						var device_id = $device.val();

						$.each(data.field_data.devices, function(k, v) {
							if (device_id === v.id) {
								var device_data = {
									endpoint_id: device_id,
									endpoint_type: 'device',
									endpoint_name: v.name
								};

								data.data.endpoints.push(device_data);

								data.data.endpoints.sort(function(a, b) {
									return a.endpoint_name.toLowerCase() > b.endpoint_name.toLowerCase();
								});

								self.groupsRenderEndpointList(data, groups_html);
								//$device.val('empty_option_device');
								$device.val('null').trigger("chosen:updated");
							}
						});
					}
				};

			$('#select_user_id', groups_html).change(function() {
				add_user();
				self.groupsRenderTable(groups_html);
			});
			$('#select_device_id', groups_html).change(function() {
				add_device();
				self.groupsRenderTable(groups_html);
			});

			/*
			groups_html.find('#group-form').on('click', '.action_endpoint.delete', function() {

				var endpoint_id = $(this).data('id');
				//removes it from the grid
				$('#row_endpoint_' + endpoint_id, groups_html).remove();
				//re-add it to the dropdown
				$('#option_endpoint_' + endpoint_id, groups_html).show();
				//if grid empty, add no data line
				if ($('.rows .row', groups_html).size() === 0) {
					$('.rows', groups_html)
						.append($(self.getTemplate({
							name: 'endpoint_row',
							submodule: 'groups'
						})));
				}

				var new_list = [];

				$.each(data.data.endpoints, function(k, v) {
					if (!(v.endpoint_id === endpoint_id)) {
						new_list.push(v);
					}
				});

				data.data.endpoints = new_list;

				// reapply odd/even classes after the deletion
				self.groupsRenderTable(groups_html);

			});
			*/

			groups_html.find('#group-form').on('click', '.action_endpoint.delete', function() {

				var endpoint_id = $(this).data('id');
			
				// Removes it from the grid
				$('#row_endpoint_' + endpoint_id, groups_html).remove();
			
				// Re-add it to the dropdown
				$('#option_endpoint_' + endpoint_id, groups_html).prop('disabled', false).show();
				$('#select_user_id', groups_html).trigger("chosen:updated");
				$('#select_device_id', groups_html).trigger("chosen:updated");
			
				// If grid empty, add no data line
				if ($('.rows .row', groups_html).length === 0) {
					$('.rows', groups_html)
						.append($(self.getTemplate({
							name: 'endpoint_row',
							submodule: 'groups'
						})));
				}
			
				// Remove from the data array
				var new_list = data.data.endpoints.filter(v => v.endpoint_id !== endpoint_id);
				data.data.endpoints = new_list;
			
				// Reapply odd/even classes after the deletion
				self.groupsRenderTable(groups_html);
			
			});
			
			(target)
				.empty()
				.append(groups_html);
		},
		
		// Added for the subscribed event to avoid refactoring mediaEdit
		_groupsEdit: function(args) {
			var self = this;
			self.groupsEdit(args.data, args.parent, args.target, args.callbacks, args.data_defaults);
		},

		groupsEdit: function(data, _parent, _target, _callbacks, data_defaults) {
			var self = this,
				parent = _parent || $('#groups-content'),
				target = _target || $('#groups-view', parent),
				callbacks = {
					save_success: _callbacks.save_success,
					save_error: _callbacks.save_error,
					delete_success: _callbacks.delete_success,
					delete_error: _callbacks.delete_error,
					after_render: _callbacks.after_render
				},
				defaults = {
					data: $.extend(true, {
						endpoints: {},
						music_on_hold: {}
					}, data_defaults || {}),
					field_data: {}
				};

			if (miscSettings.callflowButtonsWithinHeader) {
				self.groupsSubmoduleButtons(data);
			};

			monster.parallel({
				device_list: function(callback) {
					self.groupsRequestDeviceList({
						success: function(data) {
							defaults.field_data.devices = data;
							callback(null, data);
						}
					});
				},
				user_list: function(callback) {
					self.groupsRequestUserList({
						success: function(data) {
							defaults.field_data.users = data;
							callback(null, {});
						}
					});
				},

				groups_get: function(callback) {
					if (typeof data === 'object' && data.id) {
						self.callApi({
							resource: 'group.get',
							data: {
								accountId: self.accountId,
								groupId: data.id
							},
							success: function(data) {
								callback(null, data);
							}
						});
					} else {
						callback(null, {});
					}
				}
			}, function(err, results) {
				var render_data = defaults;

				if (typeof data === 'object' && data.id) {
					render_data = $.extend(true, defaults, results.groups_get);
				}

				render_data = self.groupsFormatData(render_data);

				self.groupsRender(render_data, target, callbacks);
			});
		},
		

		groupsRenderEndpointList: function(data, parent) {
			var self = this;

			$('.rows', parent).empty();

			if ('endpoints' in data.data && data.data.endpoints.length > 0) {
				$.each(data.data.endpoints, function(k, item) {
					$('.rows', parent)
						.append($(self.getTemplate({
							name: 'endpoint_row',
							data: {
								...item,
								miscSettings: miscSettings
							},
							submodule: 'groups'
						})));
					$('#option_endpoint_' + item.endpoint_id, parent).hide();
				});
			} else {
				$('.rows', parent)
					.empty()
					.append($(self.getTemplate({
						name: 'endpoint_row',
						submodule: 'groups'
					})));
			}
		},

		groupsCleanFormData: function(form_data, field_data) {
			delete form_data.extra;
		},

		groupsFormatData: function(data) {
			var user_item,
				endpoint_item,
				list_endpoint = [];

			$.each(data.field_data.users, function(k, v) {
				if (v.id in data.data.endpoints) {
					endpoint_item = {
						endpoint_type: 'user',
						endpoint_id: v.id,
						endpoint_name: v.first_name + ' ' + v.last_name,
						endpoint_weight: data.data.endpoints[v.id].weight || 0
					};

					list_endpoint.push(endpoint_item);
				}
			});

			$.each(data.field_data.devices, function(k, v) {
				if (v.id in data.data.endpoints) {
					endpoint_item = {
						endpoint_type: 'device',
						endpoint_id: v.id,
						endpoint_name: v.name,
						endpoint_weight: data.data.endpoints[v.id].weight || 0
					};

					list_endpoint.push(endpoint_item);
				}
			});

			list_endpoint.sort(function(a, b) {
				return a.endpoint_weight - b.endpoint_weight;
			});

			data.data.endpoints = list_endpoint;

			return data;
		},

		groupsDefineActions: function(args) {
			var self = this,
				callflow_nodes = args.actions,
				hideCallflowAction = args.hideCallflowAction;

			// set hideAdd variable for use elsewhere
			hideAdd = args.hideAdd;
			miscSettings = args.miscSettings;

			// function to determine if an action should be listed
			var determineIsListed = function(key) {
				return !(hideCallflowAction.hasOwnProperty(key) && hideCallflowAction[key] === true);
			};

			var actions = {
				'ring_group[]': {
					name: self.i18n.active().oldCallflows.ring_group,
					icon: 'ring_group',
					google_icon: 'group',
					category: self.i18n.active().oldCallflows.basic_cat,
					module: 'ring_group',
					tip: self.i18n.active().oldCallflows.ring_group_tip,
					data: {
						name: ''
					},
					rules: [
						{
							type: 'quantity',
							maxSize: '1'
						}
					],
					isUsable: 'true',
					isListed: determineIsListed('ring_group[]'),
					weight: 20,
					caption: function(node) {
						return node.getMetadata('name') || '';
					},
					edit: function(node, callback) {
						self.groupsEditRingGroup(node, callback);
					}
				},
				'groups': {
					name: self.i18n.active().callflows.groups.title,
					module: 'groups',
					listEntities: function(callback) {
						
						var groupFilters = {
							paginate: false
						};

						if (miscSettings.hidePrgFromGroupList) {
							groupFilters['filter_not_group_type'] = 'personal';
						}
						
						self.callApi({
							resource: 'group.list',
							data: {
								accountId: self.accountId,
								filters: groupFilters
							},
							success: function(data, status) {
								callback && callback(data.data);
							}
						});
					},
					editEntity: 'callflows.groups.edit'
				},
				'page_group[]': {
					name: self.i18n.active().oldCallflows.page_group,
					icon: 'ring_group',
					google_icon: 'adaptive_audio_mic',
					category: self.i18n.active().oldCallflows.advanced_cat,
					module: 'page_group',
					tip: self.i18n.active().oldCallflows.page_group_tip,
					data: {
						name: ''
					},
					rules: [
						{
							type: 'quantity',
							maxSize: '1'
						}
					],
					isUsable: 'true',
					isListed: determineIsListed('page_group[]'),
					weight: 30,
					caption: function(node) {
						return node.getMetadata('name') || '';
					},
					edit: function(node, callback) {
						self.groupsEditPageGroup(node, callback);
					}
				},

				/*'eavesdrop[]': {
					name: self.i18n.active().callflows.eavesdrop.name,
					icon: 'headset',
					category: self.i18n.active().oldCallflows.advanced_cat,
					module: 'eavesdrop',
					tip: self.i18n.active().callflows.eavesdrop.tip,
					data: {},
					rules: [
						{
							type: 'quantity',
							maxSize: '1'
						}
					],
					isUsable: 'true',
					weight: 48,
					caption: function(node) {
						return '';
					},
					edit: function(node, callback) {
						self.groupsGetEndpoints(function(formattedData) {
							var popup, popup_html;

							popup_html = $(self.getTemplate({
								name: 'eavesdrop',
								data: {
									fieldData: formattedData,
									data: {
										'selectedId': node.getMetadata('device_id') || node.getMetadata('user_id') || '',
										'approvedId': node.getMetadata('approved_device_id') || node.getMetadata('approved_user_id') || node.getMetadata('approved_group_id') || ''
									}
								},
								submodule: 'groups'
							}));

							monster.ui.tooltips(popup_html);

							$('#add', popup_html).click(function() {
								var setData = function(field, value) {
									if (value === 'endpoint_empty') {
										node.deleteMetadata('user_id');
										node.deleteMetadata('device_id');
									} else if (value === 'approved_empty') {
										node.deleteMetadata('approved_user_id');
										node.deleteMetadata('approved_group_id');
										node.deleteMetadata('approved_device_id');
									} else {
										node.setMetadata(field, value);
									}
								};

								var endpointField = $('#endpoint_selector option:selected').data('type') + '_id',
									endpointVal = $('#endpoint_selector option:selected').val(),
									approvedEndpointField = 'approved_' + $('#approved_endpoint_selector option:selected').data('type') + '_id',
									approvedEndpointVal = $('#approved_endpoint_selector option:selected').val();

								setData(endpointField, endpointVal);
								setData(approvedEndpointField, approvedEndpointVal);

								popup.dialog('close');
							});

							popup = monster.ui.dialog(popup_html, {
								title: self.i18n.active().callflows.eavesdrop.title,
								beforeClose: function() {
									if (typeof callback === 'function') {
										callback();
									}
								}
							});
						});
					}
				},*/

				/*'intercept[]': {
					name: self.i18n.active().callflows.intercept.name,
					icon: 'uturn_arrow',
					category: self.i18n.active().oldCallflows.advanced_cat,
					module: 'intercept',
					tip: self.i18n.active().callflows.intercept.tip,
					data: {},
					rules: [
						{
							type: 'quantity',
							maxSize: '1'
						}
					],
					isUsable: 'true',
					weight: 48,
					caption: function(node) {
						return '';
					},
					edit: function(node, callback) {
						self.groupsGetEndpoints(function(formattedData) {
							var popup, popup_html;

							popup_html = $(self.getTemplate({
								name: 'intercept',
								data: {
									fieldData: formattedData,
									data: {
										'selectedId': node.getMetadata('device_id') || node.getMetadata('user_id') || '',
										'approvedId': node.getMetadata('approved_device_id') || node.getMetadata('approved_user_id') || node.getMetadata('approved_group_id') || ''
									}
								},
								submodule: 'groups'
							}));

							monster.ui.tooltips(popup_html);

							$('#add', popup_html).click(function() {
								var setData = function(field, value) {
									if (value === 'endpoint_empty') {
										node.deleteMetadata('user_id');
										node.deleteMetadata('device_id');
									} else if (value === 'approved_empty') {
										node.deleteMetadata('approved_user_id');
										node.deleteMetadata('approved_group_id');
										node.deleteMetadata('approved_device_id');
									} else {
										node.setMetadata(field, value);
									}
								};

								var endpointField = $('#endpoint_selector option:selected').data('type') + '_id',
									endpointVal = $('#endpoint_selector option:selected').val(),
									approvedEndpointField = 'approved_' + $('#approved_endpoint_selector option:selected').data('type') + '_id',
									approvedEndpointVal = $('#approved_endpoint_selector option:selected').val();

								setData(endpointField, endpointVal);
								setData(approvedEndpointField, approvedEndpointVal);

								popup.dialog('close');
							});

							popup = monster.ui.dialog(popup_html, {
								title: self.i18n.active().callflows.intercept.title,
								beforeClose: function() {
									if (typeof callback === 'function') {
										callback();
									}
								}
							});
						});
					}
				},*/

				'ring_group_toggle[action=login]': {
					name: self.i18n.active().callflows.ringGroupToggle.loginTitle,
					icon: 'ring_group',
					google_icon: 'group_add',
					category: self.i18n.active().callflows.ringGroupToggle.category,
					module: 'ring_group_toggle',
					tip: self.i18n.active().callflows.ringGroupToggle.loginTip,
					data: {
						action: 'login',
						callflow_id: 'null'
					},
					rules: [
						{
							type: 'quantity',
							maxSize: '1'
						}
					],
					isUsable: 'true',
					isListed: determineIsListed('ring_group_toggle[action=login]'),
					weight: 1,
					caption: function(node, caption_map) {
						var id = node.getMetadata('callflow_id'),
							return_value = '';

						if (id in caption_map) {
							if (caption_map[id].hasOwnProperty('name')) {
								return_value = caption_map[id].name;
							} else if (caption_map[id].hasOwnProperty('numbers')) {
								return_value = caption_map[id].numbers.toString();
							}
						}

						return return_value;
					},
					edit: function(node, callback) {
						self.callApi({
							resource: 'callflow.list',
							data: {
								accountId: self.accountId,
								filters: { 
									paginate: false
								}
							},
							success: function(data, status) {

								var popup, popup_html, _data = [];
	
								function filterCallflows(callflow, filterRingGroup) {
									if (!callflow.featurecode && callflow.id !== self.flow.id) {
										// additional filtering based on ringGroupToggleActionFilterCallflows
										if (filterRingGroup) {
											return callflow.modules.includes('ring_group') && callflow.type !== 'mainUserCallflow';
										}
										return true; // No additional filter needed
									}
									return false;
								}

								$.each(data.data, function() {
									if (filterCallflows(this, miscSettings.ringGroupToggleActionFilterCallflows)) {
										this.name = this.name || (this.numbers ? this.numbers.toString() : self.i18n.active().oldCallflows.no_numbers);
										_data.push(this);
									}
								});

								var selectedId = node.getMetadata('callflow_id') || '',
									selectedItem = _.find(_data, { id: selectedId });

								if (!selectedItem && selectedId) {
									self.checkItemExists({
										selectedId: selectedId,
										itemList: _data,
										resource: 'callflow',
										resourceId: 'callflowId',
										callback: function(itemNotFound) { 
											renderPopup(itemNotFound);
										}
									});
								} else {
									renderPopup(false);
								}

								function renderPopup(itemNotFound) {
									popup_html = $(self.getTemplate({
										name: 'ring_group_login_dialog',
										data: {
											objects: {
												type: 'callflow',
												items: _.sortBy(_data, 'name'),
												selected: node.getMetadata('callflow_id') || ''
											}
										},
										submodule: 'groups'
									}));

									var selector = popup_html.find('#object-selector');

									if (itemNotFound) {
										selector.attr("data-placeholder", "Configured Callflow Not Found").addClass("item-not-found").trigger("chosen:updated");
									}

									selector.on("change", function() {
										if ($(this).val() !== null) {
											$(this).removeClass("item-not-found");
										}
									});

									// add search to dropdown
									popup_html.find('#object-selector').chosen({
										width: '100%',
										disable_search_threshold: 0,
										search_contains: true
									}).on('chosen:showing_dropdown', function() {
										popup_html.closest('.ui-dialog-content').css('overflow', 'visible');
									});

									popup_html.find('.select_wrapper').addClass('dialog_popup');

									// enable or disable the save button based on the dropdown value
									function toggleSaveButton() {
										var selectedValue = $('#object-selector', popup_html).val();
										
										if (selectedValue == 'null') {
											$('#add', popup_html).prop('disabled', true);
										} else {
											$('#add', popup_html).prop('disabled', false);
										}
									}

									toggleSaveButton();

									$('#object-selector', popup_html).change(toggleSaveButton);

									$('#add', popup_html).click(function() {
										node.setMetadata('callflow_id', $('#object-selector', popup_html).val());

										node.caption = $('#object-selector option:selected', popup_html).text();

										popup.dialog('close');
									});

									popup = monster.ui.dialog(popup_html, {
										title: self.i18n.active().callflows.ringGroupToggle.loginPopupTitle,
										beforeClose: function() {
											if (typeof callback === 'function') {
												callback();
											}
										}
									});
								}
							}
						});
					}
				},
				'ring_group_toggle[action=logout]': {
					name: self.i18n.active().callflows.ringGroupToggle.logoutTitle,
					icon: 'ring_group',
					google_icon: 'group_remove',
					category: self.i18n.active().callflows.ringGroupToggle.category,
					module: 'ring_group_toggle',
					tip: self.i18n.active().callflows.ringGroupToggle.logoutTip,
					data: {
						action: 'logout',
						callflow_id: 'null'
					},
					rules: [
						{
							type: 'quantity',
							maxSize: '1'
						}
					],
					isUsable: 'true',
					isListed: determineIsListed('ring_group_toggle[action=logout]'),
					weight: 2,
					caption: function(node, caption_map) {
						var id = node.getMetadata('callflow_id'),
							return_value = '';

						if (id in caption_map) {
							if (caption_map[id].hasOwnProperty('name')) {
								return_value = caption_map[id].name;
							} else if (caption_map[id].hasOwnProperty('numbers')) {
								return_value = caption_map[id].numbers.toString();
							}
						}

						return return_value;
					},
					edit: function(node, callback) {
						self.callApi({
							resource: 'callflow.list',
							data: {
								accountId: self.accountId,
								filters: { paginate: false }
							},
							success: function(data, status) {
								var popup, popup_html, _data = [];

								function filterCallflows(callflow, filterRingGroup) {
									if (!callflow.featurecode && callflow.id !== self.flow.id) {
										// additional filtering based on ringGroupToggleActionFilterCallflows
										if (filterRingGroup) {
											return callflow.modules.includes('ring_group') && callflow.type !== 'mainUserCallflow';
										}
										return true; // No additional filter needed
									}
									return false;
								}

								$.each(data.data, function() {
									if (filterCallflows(this, miscSettings.ringGroupToggleActionFilterCallflows)) {
										this.name = this.name || (this.numbers ? this.numbers.toString() : self.i18n.active().oldCallflows.no_numbers);
										_data.push(this);
									}
								});

								var selectedId = node.getMetadata('callflow_id') || '',
									selectedItem = _.find(_data, { id: selectedId });

								if (!selectedItem && selectedId) {
									self.checkItemExists({
										selectedId: selectedId,
										itemList: _data,
										resource: 'callflow',
										resourceId: 'callflowId',
										callback: function(itemNotFound) { 
											renderPopup(itemNotFound);
										}
									});
								} else {
									renderPopup(false);
								}

								function renderPopup(itemNotFound) {
									popup_html = $(self.getTemplate({
										name: 'ring_group_logout_dialog',
										data: {
											objects: {
												type: 'callflow',
												items: _.sortBy(_data, 'name'),
												selected: node.getMetadata('callflow_id') || ''
											}
										},
										submodule: 'groups'
									}));

									var selector = popup_html.find('#object-selector');

									if (itemNotFound) {
										selector.attr("data-placeholder", "Configured Callflow Not Found").addClass("item-not-found").trigger("chosen:updated");
									}

									selector.on("change", function() {
										if ($(this).val() !== null) {
											$(this).removeClass("item-not-found");
										}
									});

									// add search to dropdown
									popup_html.find('#object-selector').chosen({
										width: '100%',
										disable_search_threshold: 0,
										search_contains: true
									}).on('chosen:showing_dropdown', function() {
										popup_html.closest('.ui-dialog-content').css('overflow', 'visible');
									});

									popup_html.find('.select_wrapper').addClass('dialog_popup');

									// enable or disable the save button based on the dropdown value
									function toggleSaveButton() {
										var selectedValue = $('#object-selector', popup_html).val();
										
										if (selectedValue == 'null') {
											$('#add', popup_html).prop('disabled', true);
										} else {
											$('#add', popup_html).prop('disabled', false);
										}
									}

									toggleSaveButton();

									$('#object-selector', popup_html).change(toggleSaveButton);

									$('#add', popup_html).click(function() {
										node.setMetadata('callflow_id', $('#object-selector', popup_html).val());

										node.caption = $('#object-selector option:selected', popup_html).text();

										popup.dialog('close');
									});

									popup = monster.ui.dialog(popup_html, {
										title: self.i18n.active().callflows.ringGroupToggle.logoutPopupTitle,
										beforeClose: function() {
											if (typeof callback === 'function') {
												callback();
											}
										}
									});
								}
							}
						});
					}
				}
			}

			$.extend(callflow_nodes, actions);

		},

		groupsGetEndpoints: function(callback) {
			var self = this;

			monster.parallel({
				'group': function(callback) {
					self.groupsGroupList(function(data) {
						callback(null, data);
					});
				},
				'user': function(callback) {
					self.groupsRequestUserList({
						success: function(data) {
							callback(null, data);
						}
					});
				},
				'device': function(callback) {
					self.groupsRequestDeviceList({
						success: function(data) {
							callback(null, data);
						}
					});
				}
			}, function(err, results) {
				var data = self.groupsFormatEndpoints(results);

				callback(data);
			});
		},

		groupsFormatEndpoints: function(data) {
			_.each(data.user, function(user) {
				user.name = user.first_name + ' ' + user.last_name;
			});

			return data;
		},

		/**
		 * Builds the one alphabetical catalogue of users, devices and groups that the
		 * ring group and page group editors pick their members from, and resolves this
		 * node's saved members against it. A member that cannot be resolved points at an
		 * entity that has since been deleted, and is reported as stale rather than shown.
		 */
		groupsLoadEndpointCatalogue: function(node, options, globalCallback) {
			var self = this,
				i18n = self.i18n.active(),
				default_timeout = '20',
				default_delay = '0',
				metadataEndpoints = node.getMetadata('endpoints') || [],
				// the pick lists only ever need a handful of keys, so ask for those alone
				// rather than pulling whole documents for every user and device on the
				// account - 5.x honours the projection, 4.x ignores it and returns its
				// usual summary, which simply carries no presence_id to show
				userFields = ['id', 'first_name', 'last_name', 'presence_id'],
				deviceFields = ['id', 'name', 'owner_id', 'dimension', 'presence_id'],
				groupFields = ['id', 'name', 'userid'],
				requests = {
					devices: function(callback) {
						self.groupsRequestDeviceList({
							data: {
								filters: {
									fields: deviceFields
								}
							},
							success: function(data) {
								callback(null, data);
							}
						}, false, true);
					},
					groups: function(callback) {
						self.groupsGroupList(function(data) {
							callback(null, data);
						}, false, groupFields);
					},
					users: function(callback) {
						self.groupsRequestUserList({
							data: {
								filters: {
									fields: userFields
								}
							},
							success: function(data) {
								callback(null, data);
							}
						});
					}
				};

			// the ringback list belongs to the ring group editor alone
			if (_.get(options, 'includeMedia') !== false) {
				requests.media = function(callback) {
					self.groupsMediaList(function(data) {
						callback(null, data);
					});
				};
			}

			// phone only devices and personal ring groups are only separate categories when
			// the account filters the pick lists - without that setting neither request
			// carries a filter, so both would just fetch a second copy of a list we already
			// have and then be thrown away
			if (miscSettings.filterRingGroupLists) {
				requests.phoneOnlyDevices = function(callback) {
					self.groupsRequestDeviceList({
						data: {
							filters: {
								fields: deviceFields
							}
						},
						success: function(data) {
							callback(null, data);
						}
					}, true, true);
				};

				requests.personalRingGroups = function(callback) {
					self.groupsGroupList(function(data) {
						callback(null, data);
					}, true, groupFields);
				};
			}

			monster.parallel(requests, function(err, results) {
				if (err) {
					console.error('Error occurred while fetching ring group data:', err);
					return;
				}

				var catalogue = [],
					byId = {},
					userExtensions = _.transform(results.users || [], function(extensions, user) {
						if (user.presence_id) {
							extensions[user.id] = String(user.presence_id);
						}
					}, {}),
					categories = miscSettings.filterRingGroupLists
						? [
							{ key: 'personal_ring_group', endpointType: 'group', label: i18n.callflows.ring_groups.personal_ring_groups, list: results.personalRingGroups },
							{ key: 'group', endpointType: 'group', label: i18n.callflows.ring_groups.groups, list: results.groups },
							{ key: 'phone_only_device', endpointType: 'device', label: i18n.callflows.ring_groups.phone_only_devices, list: results.phoneOnlyDevices },
							{ key: 'user', endpointType: 'user', label: i18n.callflows.ring_groups.users, list: results.users },
							{ key: 'device', endpointType: 'device', label: i18n.callflows.ring_groups.devices, list: results.devices }
						]
						: [
							{ key: 'user', endpointType: 'user', label: i18n.callflows.ring_groups.users, list: results.users },
							{ key: 'device', endpointType: 'device', label: i18n.callflows.ring_groups.devices, list: results.devices },
							{ key: 'group', endpointType: 'group', label: i18n.callflows.ring_groups.groups, list: results.groups }
						];

				// a user keeps their extension in presence_id, and so does a phone only
				// (communal) device - an owned device's presence_id is its owner's, which
				// would read as the device having a number of its own, so it is left off; a
				// personal ring group borrows the extension of the user named by userid
				var extensionFor = function(entity, category) {
					if (category.endpointType === 'user') {
						return entity.presence_id || '';
					}

					if (category.endpointType === 'device') {
						return _.get(entity, 'dimension.type') === 'communal'
							? (entity.presence_id || '')
							: '';
					}

					return entity.userid
						? (userExtensions[entity.userid] || '')
						: '';
				};

				var addToCatalogue = function(entity, category) {
					if (!entity || !entity.id || !category || byId.hasOwnProperty(entity.id)) {
						return;
					}

					var name = category.endpointType === 'user'
						? entity.first_name + ' ' + entity.last_name
						: entity.name;

					byId[entity.id] = {
						id: entity.id,
						name: name,
						// lowercased once here rather than once per entity on every keystroke
						// in the picker
						searchName: (name || '').toLowerCase(),
						extension: extensionFor(entity, category),
						endpoint_type: category.endpointType,
						owner_id: entity.owner_id || '',
						// a personal ring group rings its owner's own devices, so a per member
						// delay has no effect on one. 5.x names the owning user in userid, and
						// an account that filters the pick lists gives them a category of their
						// own - on 4.x without that filter there is nothing to tell one apart, so
						// it is treated as an ordinary group
						isPersonal: category.key === 'personal_ring_group'
							|| (category.endpointType === 'group' && !!entity.userid),
						category: category.key,
						categoryLabel: category.label
					};

					catalogue.push(byId[entity.id]);
				};

				var buildMembers = function(hiddenDevices) {
					var members = [],
						staleCount = 0;

					_.each(metadataEndpoints, function(endpoint) {
						var known = byId[endpoint.id];

						if (!known && hiddenDevices.hasOwnProperty(endpoint.id)) {
							// a real device that the pick lists filter out - make it pickable so
							// removing it by mistake stays undoable while the dialog is open
							addToCatalogue(hiddenDevices[endpoint.id], _.find(categories, { key: 'device' }));
							known = byId[endpoint.id];
						}

						if (!known) {
							staleCount++;
							return;
						}

						members.push({
							id: known.id,
							name: known.name,
							extension: known.extension,
							endpoint_type: known.endpoint_type,
							owner_id: known.owner_id,
							isPersonal: known.isPersonal,
							delay: _.isUndefined(endpoint.delay) ? default_delay : endpoint.delay,
							timeout: _.isUndefined(endpoint.timeout) ? default_timeout : endpoint.timeout
						});
					});

					globalCallback({
						catalogue: _.sortBy(catalogue, 'searchName'),
						members: members,
						staleCount: staleCount,
						media: _.sortBy(results.media, function(medium) {
							return (medium.name || '').toLowerCase();
						})
					});
				};

				_.each(categories, function(category) {
					_.each(category.list, function(entity) {
						addToCatalogue(entity, category);
					});
				});

				// a member the pick lists cannot account for is either a device the account
				// filters hide (hot desks, legacy pbx, landlines) or a reference to something
				// that has since been deleted. Only then is the full, unfiltered device list
				// worth fetching - on a large account it is the most expensive request of the
				// lot, and most ring groups never need it
				var needsHiddenDevices = miscSettings.filterRingGroupLists
					&& _.some(metadataEndpoints, function(endpoint) {
						return !byId.hasOwnProperty(endpoint.id);
					});

				if (!needsHiddenDevices) {
					buildMembers({});
					return;
				}

				self.groupsRequestAllDevices(function(devices) {
					buildMembers(_.keyBy(devices, 'id'));
				});
			});
		},

		// the member picker, the member list and the rules for adding and removing a
		// member are identical in the ring group and page group editors - only the
		// settings above them and what each one saves differ, so both bind this and
		// keep their own form handling to themselves
		groupsBindGroupEditor: function(args) {
			var self = this,
				i18n = self.i18n.active(),
				$editor = args.$editor,
				catalogue = args.catalogue,
				hideTiming = args.hideTiming === true,
				removeTitle = args.removeTitle,
				defaultDelay = args.defaultDelay || '0',
				defaultTimeout = args.defaultTimeout || '20',
				$members = $('.rg-member-list', $editor),
				$picker = $('.rg-picker', $editor),
				$results = $('.rg-picker-results', $editor),
				$search = $('.rg-search-input', $editor),
				$category = $('.rg-category', $editor);

			var renderMember = function(entity, delay, timeout) {
				// a delay cannot be applied to a personal ring group, so its field is held
				// at zero rather than left showing a number that would never take effect
				var isPersonal = entity.isPersonal === true;

				return self.getTemplate({
					name: 'ring_group_editor_member',
					data: {
						id: entity.id,
						name: entity.name,
						extension: entity.extension || '',
						endpoint_type: entity.endpoint_type,
						owner_id: entity.owner_id || '',
						isPersonal: isPersonal,
						delay: isPersonal ? '0' : delay,
						timeout: timeout,
						// a page group rings everyone at once, so it has no per member
						// delay or timeout to show
						hideTiming: hideTiming,
						removeTitle: removeTitle
					},
					submodule: 'groups'
				});
			};

			// Chosen keeps its control and its drop looking like a single piece while the
			// drop is open - the picker does the same, so the search box holds the active
			// border and loses its bottom corners for as long as the results show
			var closeResults = function() {
				$results.addClass('rg-hidden');
				$picker.removeClass('rg-picker-open');
			};

			var refreshState = function() {
				var count = $('.rg-member', $editor).length,
					isNamed = $.trim($('.rg-name', $editor).val()) !== '';

				$('.rg-empty', $editor).toggleClass('rg-hidden', count > 0);
				$('.rg-save', $editor).prop('disabled', !(count > 0 && isNamed));
			};

			var memberIds = function() {
				var ids = {};

				$('.rg-member', $editor).each(function() {
					ids[$(this).data('id')] = true;
				});

				return ids;
			};

			// The catalogue is one alphabetical list across every type, so a flat cap
			// would fill up with whichever type happens to sort first (all devices, on
			// an account that names them numerically). Cap per category instead, so
			// "All types" always shows some of each.
			var renderResults = function() {
				var query = $.trim($search.val()).toLowerCase(),
					category = $category.val(),
					taken = memberIds(),
					isEveryType = category === 'all',
					limit = isEveryType ? 12 : 200,
					seen = {},
					truncated = false,
					matches = [];

				_.each(catalogue, function(entity) {
					if (taken.hasOwnProperty(entity.id)) {
						return;
					}
					if (!isEveryType && entity.category !== category) {
						return;
					}
					if (query
						&& entity.searchName.indexOf(query) === -1
						&& (entity.extension || '').indexOf(query) === -1) {
						return;
					}

					seen[entity.category] = (seen[entity.category] || 0) + 1;

					if (seen[entity.category] > limit) {
						truncated = true;
						return;
					}

					matches.push(entity);
				});

				// the panel itself carries the border and the rounded bottom corners, so
				// the scrolling happens one level in - a scrollbar sitting inside a rounded
				// box squares off the corner it occupies
				var $scroll = $('<div class="rg-picker-scroll"/>');

				if (matches.length) {
					$scroll.html(_.map(matches, function(entity) {
						return self.getTemplate({
							name: 'ring_group_editor_result',
							data: entity,
							submodule: 'groups'
						});
					}).join(''));
				} else {
					$scroll
						.html('<div class="rg-picker-message"></div>')
						.find('.rg-picker-message').text(i18n.callflows.ringGroupEditor.noResults);
				}

				if (truncated) {
					$scroll
						.append('<div class="rg-picker-message rg-picker-more"></div>')
						.find('.rg-picker-more').text(i18n.callflows.ringGroupEditor.keepTyping);
				}

				// rebuilt from scratch every time, so it always opens scrolled to the top
				$results.empty().append($scroll).removeClass('rg-hidden');
				$picker.addClass('rg-picker-open');
			};

			var addMember = function(entity) {
				$members.append(renderMember(entity, defaultDelay, defaultTimeout));
				refreshState();
			};

			// same rule the legacy dialogs enforced: a device whose owner is already a
			// member, or a user who already has member devices, offers to drop the other
			var addWithConflictCheck = function(entity) {
				var conflicts = [],
					message;

				if (entity.endpoint_type === 'device' && entity.owner_id) {
					message = i18n.oldCallflows.the_owner_of_this_device_is_already;
					$('.rg-member', $editor).each(function() {
						if ($(this).data('id') === entity.owner_id) {
							conflicts.push(this);
						}
					});
				} else if (entity.endpoint_type === 'user') {
					message = i18n.oldCallflows.this_user_has_already_some_devices;
					$('.rg-member', $editor).each(function() {
						if ($(this).data('owner_id') === entity.id) {
							conflicts.push(this);
						}
					});
				}

				if (!conflicts.length) {
					addMember(entity);
					renderResults();
					return;
				}

				monster.ui.confirm(message, function() {
					$(conflicts).remove();
					addMember(entity);
					renderResults();
				});
			};

			// ---- member picker ------------------------------------------------

			$editor
				.on('focusin', '.rg-search-input', function() {
					renderResults();
				})
				// changing the type must not pop the list open by itself - only refresh it
				// when the user already has it open
				.on('change', '.rg-category', function() {
					if (!$results.hasClass('rg-hidden')) {
						renderResults();
					}
				})
				.on('input', '.rg-search-input', _.debounce(function() {
					$('.rg-search-clear', $editor).toggleClass('rg-hidden', $search.val() === '');
					renderResults();
				}, 150))
				.on('click', '.rg-search-clear', function() {
					$search.val('').focus();
					$(this).addClass('rg-hidden');
					renderResults();
				})
				.on('click', '.rg-result', function() {
					var entity = _.find(catalogue, { id: $(this).data('id') });

					if (entity) {
						addWithConflictCheck(entity);
					}
				})
				.on('keydown', '.rg-search-input', function(e) {
					// escape closes the picker rather than the whole dialog
					if (e.which === 27) {
						e.stopPropagation();
						closeResults();
					}
				})
				.on('click', function(e) {
					if (!$(e.target).closest('.rg-picker').length) {
						closeResults();
					}
				});

			// ---- members --------------------------------------------------------

			$editor
				.on('click', '.rg-remove', function() {
					$(this).closest('.rg-member').remove();
					refreshState();

					if (!$results.hasClass('rg-hidden')) {
						renderResults();
					}
				})
				.on('input', '.rg-name', function() {
					refreshState();
				});

			return {
				refreshState: refreshState,

				renderMembers: function(members) {
					$members.html(_.map(members, function(member) {
						return renderMember(member, member.delay, member.timeout);
					}).join(''));
				},

				// left to the caller so it runs once the dialog has the editor in the
				// document, exactly as it did before this was shared
				initSortable: function() {
					$members.sortable({
						items: '> .rg-member',
						handle: '.rg-handle',
						axis: 'y',
						tolerance: 'pointer',
						placeholder: 'rg-placeholder',
						forcePlaceholderSize: true
					});
				}
			};
		},

		groupsEditRingGroup: function(node, callback) {
			var self = this,
				i18n = self.i18n.active(),
				default_timeout = '20',
				default_delay = '0';

			self.groupsLoadEndpointCatalogue(node, {}, function(data) {
				var popup,
					mediaId = node.getMetadata('ringback') || 'default',
					isShoutcast = mediaId.indexOf('://') >= 0 && mediaId !== 'silence_stream://300000',
					strategy = node.getMetadata('strategy') || 'simultaneous',
					$editor = $(self.getTemplate({
						name: 'ring_group_editor',
						data: {
							form: {
								name: node.getMetadata('name') || '',
								repeats: node.getMetadata('repeats') || 1,
								strategy: {
									selected: strategy,
									items: [
										{ id: 'simultaneous', name: i18n.oldCallflows.at_the_same_time },
										{ id: 'single', name: i18n.oldCallflows.in_order }
									]
								},
								ringback: {
									selected: isShoutcast ? 'shoutcast_url' : mediaId,
									isShoutcast: isShoutcast,
									shoutcastValue: isShoutcast ? mediaId : '',
									items: $.merge([
										{ id: 'default', name: i18n.oldCallflows.default, class: 'uneditable' },
										{ id: 'silence_stream://300000', name: i18n.oldCallflows.silence, class: 'uneditable' },
										{ id: 'shoutcast_url', name: i18n.callflows.media.shoutcastURL, class: 'uneditable' }
									], data.media)
								}
							},
							miscSettings: miscSettings
						},
						submodule: 'groups'
					})),
					editor = self.groupsBindGroupEditor({
						$editor: $editor,
						catalogue: data.catalogue,
						defaultDelay: default_delay,
						defaultTimeout: default_timeout,
						removeTitle: i18n.callflows.ringGroupEditor.remove
					});

				var toPositiveInt = function(value, fallback) {
					var parsed = parseInt(value, 10);

					return (isNaN(parsed) || parsed < 0) ? parseInt(fallback, 10) : parsed;
				};

				var refreshRingbackControls = function() {
					var isShoutcastSelected = $('.rg-ringback', $editor).val() === 'shoutcast_url';

					$('.rg-shoutcast-field', $editor).toggleClass('rg-hidden', !isShoutcastSelected);
					$('.rg-media-edit', $editor).toggleClass('rg-hidden', $('.rg-ringback option:selected', $editor).hasClass('uneditable'));
				};

				// ---- settings -------------------------------------------------------

				$('.rg-strategy', $editor).on('change', function() {
					$('.rg-members', $editor).toggleClass('rg-no-delay', $(this).val() === 'single');
				});

				$('.rg-ringback', $editor).on('change', function() {
					if ($(this).val() !== 'shoutcast_url') {
						$('.rg-shoutcast-url', $editor).val('');
					}

					refreshRingbackControls();
				});

				$('.rg-media-action', $editor).on('click', function() {
					var isCreation = $(this).data('action') === 'create',
						mediaData = isCreation ? {} : { id: $('.rg-ringback', $editor).val() };

					monster.pub('callflows.media.editPopup', {
						data: mediaData,
						callback: function(_mediaData) {
							if (!_mediaData) {
								return;
							}

							var $ringback = $('.rg-ringback', $editor);

							if (isCreation) {
								$ringback.append($('<option/>', { value: _mediaData.id, text: _mediaData.name }));
							} else {
								$ringback.find('option[value="' + _mediaData.id + '"]').text(_mediaData.name);
							}

							$ringback.val(_mediaData.id).trigger('chosen:updated');
							refreshRingbackControls();
						}
					});
				});

				$('.rg-repeats', $editor).on('change', function() {
					var repeats = parseInt($(this).val(), 10);

					if (isNaN(repeats) || repeats < 1 || repeats > 99) {
						$(this).val(1);
						monster.ui.alert('warning', i18n.oldCallflows.ring_group_attempts_per_member_invalid);
					}
				});

				// ---- save -----------------------------------------------------------

				$('.rg-save', $editor).on('click', function() {
					var name = $.trim($('.rg-name', $editor).val()),
						savedStrategy = $('.rg-strategy', $editor).val(),
						ringback = $('.rg-ringback', $editor).val(),
						repeats = toPositiveInt($('.rg-repeats', $editor).val(), 1),
						endpoints = [],
						global_timeout = 0;

					if (ringback === 'shoutcast_url') {
						ringback = $.trim($('.rg-shoutcast-url', $editor).val());
					}

					if (repeats < 1) {
						repeats = 1;
					}

					$('.rg-member', $editor).each(function() {
						var $row = $(this),
							delay = toPositiveInt($('.rg-delay', $row).val(), default_delay),
							timeout = toPositiveInt($('.rg-timeout', $row).val(), default_timeout),
							endpoint = {
								id: $row.data('id'),
								endpoint_type: $row.data('endpoint_type'),
								timeout: timeout
							};

						if (savedStrategy === 'single') {
							global_timeout += timeout;
						} else {
							endpoint.delay = delay;
							global_timeout = Math.max(global_timeout, delay + timeout);
						}

						endpoints.push(endpoint);
					});

					node.setMetadata('endpoints', endpoints);
					node.setMetadata('name', name);
					node.setMetadata('strategy', savedStrategy);
					node.setMetadata('timeout', global_timeout);
					node.setMetadata('repeats', repeats);

					if (ringback === 'default') {
						node.deleteMetadata('ringback');
					} else {
						node.setMetadata('ringback', ringback);
					}

					node.caption = name;

					popup.dialog('close');
				});

				// ---- initial state --------------------------------------------------

				editor.renderMembers(data.members);

				if (strategy === 'single') {
					$('.rg-members', $editor).addClass('rg-no-delay');
				}

				if (data.staleCount > 0) {
					$('.rg-notice', $editor)
						.text(i18n.oldCallflows.ring_group_removed_members.replace('{{count}}', data.staleCount))
						.removeClass('rg-hidden');
				}

				refreshRingbackControls();
				editor.refreshState();

				popup = monster.ui.dialog($editor, {
					title: i18n.oldCallflows.ring_group,
					// the picker panel is absolutely positioned, a scrolling dialog body
					// would clip it
					autoScroll: false,
					beforeClose: function() {
						if (typeof callback === 'function') {
							callback();
						}
					}
				});

				// dropdowns use the app-wide Chosen widget for consistency with the other
				// forms; ringback gets its search box, the two short lists do not
				monster.ui.chosen($('.rg-ringback', $editor), {
					width: '100%'
				});
				monster.ui.chosen($('.rg-strategy, .rg-category', $editor), {
					width: '100%',
					disable_search: true
				});

				editor.initSortable();
			});
		},

		// same editor as the ring group, without the ring strategy, ringback and
		// per member timing a page group has no use for
		groupsEditPageGroup: function(node, callback) {
			var self = this,
				i18n = self.i18n.active();

			self.groupsLoadEndpointCatalogue(node, { includeMedia: false }, function(data) {
				var popup,
					$editor = $(self.getTemplate({
						name: 'page_group_editor',
						data: {
							form: {
								name: node.getMetadata('name') || '',
								audio: node.getMetadata('audio') || 'one-way'
							},
							miscSettings: miscSettings
						},
						submodule: 'groups'
					})),
					editor = self.groupsBindGroupEditor({
						$editor: $editor,
						catalogue: data.catalogue,
						hideTiming: true,
						removeTitle: i18n.callflows.pageGroupEditor.remove
					});

				// ---- save -----------------------------------------------------------

				$('.rg-save', $editor).on('click', function() {
					var name = $.trim($('.rg-name', $editor).val()),
						audio = $('.rg-audio', $editor).val(),
						endpoints = [];

					$('.rg-member', $editor).each(function() {
						var $row = $(this);

						endpoints.push({
							id: $row.data('id'),
							endpoint_type: $row.data('endpoint_type')
						});
					});

					node.setMetadata('endpoints', endpoints);
					node.setMetadata('name', name);
					node.setMetadata('audio', audio);

					node.caption = name;

					popup.dialog('close');
				});

				// ---- initial state --------------------------------------------------

				editor.renderMembers(data.members);

				if (data.staleCount > 0) {
					$('.rg-notice', $editor)
						.text(i18n.callflows.pageGroupEditor.removedMembers.replace('{{count}}', data.staleCount))
						.removeClass('rg-hidden');
				}

				editor.refreshState();

				popup = monster.ui.dialog($editor, {
					title: i18n.oldCallflows.page_group_title,
					// the picker panel is absolutely positioned, a scrolling dialog body
					// would clip it
					autoScroll: false,
					beforeClose: function() {
						if (typeof callback === 'function') {
							callback();
						}
					}
				});

				monster.ui.chosen($('.rg-audio, .rg-category', $editor), {
					width: '100%',
					disable_search: true
				});

				editor.initSortable();
			});
		},

		groupsGroupList: function(callback, applyFilter, fields) {
			var self = this;

			// this is the function to get groups within ring groups - need to add a setting to include or exclude personal groups
			var groupFilters = {
				paginate: false
			};

			if (miscSettings.filterRingGroupLists && !applyFilter) {
				groupFilters['filter_not_group_type'] = 'personal';
			}

			if (miscSettings.filterRingGroupLists && applyFilter) {
				groupFilters['filter_group_type'] = 'personal';
			}

			// a sparse projection, when the caller only needs a few keys - 5.x honours it,
			// 4.x ignores it and returns the usual summary
			if (!_.isEmpty(fields)) {
				groupFilters['fields'] = fields;
			}

			self.callApi({
				resource: 'group.list',
				data: {
					accountId: self.accountId,
					filters: groupFilters
				},
				success: function(data, status) {
					callback && callback(data.data);
				}
			});
		},

		groupsMediaList: function(callback) {
			var self = this;

			var mediaFilters = {
				paginate: false
			};

			if (miscSettings.filterRingGroupLists && miscSettings.hideMailboxMedia) {
				mediaFilters['filter_not_media_source'] = 'recording';
			}


			self.callApi({
				resource: 'media.list',
				data: {
					accountId: self.accountId,
					filters: mediaFilters
				},
				success: function(data, status) {
					callback && callback(data.data);
				}
			});
		},

		groupsNormalizeData: function(form_data) {
			delete form_data.users;
			return form_data;
		},

		groupsSave: function(form_data, data, success, error) {
			var self = this,
				normalized_data = self.groupsNormalizeData($.extend(true, {}, data.data, form_data));

			if (typeof data.data === 'object' && data.data.id) {
				self.callApi({
					resource: 'group.update',
					data: {
						accountId: self.accountId,
						groupId: data.data.id,
						data: normalized_data
					},
					success: function(_data) {
						success(_data.data, status, 'update');
					}
				});
			} else {
				self.callApi({
					resource: 'group.create',
					data: {
						accountId: self.accountId,
						data: normalized_data
					},
					success: function(_data) {
						success(_data.data, status, 'create');
					}
				});
			}
		},

		groupsDelete: function(data, callback) {
			var self = this;

			if (typeof data.data === 'object' && data.data.id) {
				self.callApi({
					resource: 'group.delete',
					data: {
						accountId: self.accountId,
						groupId: data.data.id
					},
					success: function(_data) {
						callback && callback(_data, status);
					}
				});
			}
		},

		groupsRequestUserList: function(args) {
			var self = this;

			self.callApi({
				resource: 'user.list',
				data: _.merge({
					accountId: self.accountId,
					filters: {
						paginate: false
					}
				}, args.data),
				success: function(data, status) {
					args.hasOwnProperty('success') && args.success(data.data);
				},
				error: function(parsedError) {
					args.hasOwnProperty('error') && args.error(parsedError);
				}
			});
		},

		groupsRequestDeviceList: function(args, applyFilter, skipSort) {
			var self = this;

			var deviceFilters = {
				paginate: false
			};

			// get phone only devices
			if (miscSettings.filterRingGroupLists && applyFilter) {
				deviceFilters['filter_dimension.type'] = 'communal';
			}

			// get all other devices with filters
			if (miscSettings.filterRingGroupLists && !applyFilter) {
				var dimensionsDeviceType = [],
					deviceType = [];

				dimensionsDeviceType.push('communal');
				dimensionsDeviceType.push('legacypbx');
				dimensionsDeviceType.push('hotdesk');

				if (miscSettings.filterRingGroupListsRemoveLandline) {
					deviceType.push('landline');
				}
				if (miscSettings.filterRingGroupListsRemoveCellphone) {
					deviceType.push('cellphone');
				}
				if (miscSettings.filterRingGroupListsRemoveFax) {
					deviceType.push('fax');
				}
				
				if (dimensionsDeviceType.length > 0) {
					deviceFilters['filter_not_dimension.type'] = dimensionsDeviceType;
				}
				
				if (deviceType.length > 0) {
					deviceFilters['filter_not_device_type'] = deviceType;
				}
			}
			
			self.callApi({
				resource: 'device.list',
				data: _.merge({
					accountId: self.accountId,
					filters: deviceFilters
				}, args.data),
				success: function(data, status) {
					// localeCompare is slow enough to matter across a few thousand devices, so
					// callers that merge these into a list they sort themselves skip it
					if (!skipSort) {
						data.data.sort(function(a, b) {
							return (a.name || '').localeCompare(b.name || '');
						});
					}

					args.hasOwnProperty('success') && args.success(data.data);
				},
				error: function(parsedError) {
					args.hasOwnProperty('error') && args.error(parsedError);
				}
			});
		},

		// complete, unfiltered device list - used to resolve ring group members that the
		// account level pane filters would otherwise hide (hot desks, legacy pbx, etc.)
		groupsRequestAllDevices: function(callback) {
			var self = this;

			self.callApi({
				resource: 'device.list',
				data: {
					accountId: self.accountId,
					filters: {
						paginate: false
					}
				},
				success: function(data, status) {
					callback(data.data);
				}
			});
		},

		groupsSubmoduleButtons: function(data) {
			var existingItem = true;
			
			if (!data.id) {
				existingItem = false;
			}
			
			var self = this,
				buttons = $(self.getTemplate({
					name: 'submoduleButtons',
					data: {
						miscSettings: miscSettings,
						existingItem: existingItem,
						hideDelete: hideAdd.groups
					}
				}));
			
			$('.entity-header-buttons').empty();
			$('.entity-header-buttons').append(buttons);

			if (!data.id) {
				$('.delete', '.entity-header-buttons').addClass('disabled');
			}
		},

		groupsRenderTable: function(groups_html) {
			$('#tab_users > .rows .row', groups_html).each(function(index, element) {
				$(element).removeClass('row-odd row-even');
				if (index % 2 === 0) {
					$(element).addClass('row-even');
				} else {
					$(element).addClass('row-odd');
				}
			})
		}

	};

	return app;
});
