import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

const TYPE_STYLES = {
  success: {
    icon: 'checkmark-circle',
    color: '#2E7D32',
    background: 'rgba(46, 125, 50, 0.12)',
  },
  error: {
    icon: 'close-circle',
    color: '#C62828',
    background: 'rgba(198, 40, 40, 0.12)',
  },
  info: {
    icon: 'information-circle',
    color: '#E06C0E',
    background: 'rgba(224, 108, 14, 0.12)',
  },
};

const FeedbackModal = ({
  visible,
  type = 'info',
  title = '',
  message = '',
  actions = [],
  onClose = () => {},
  dismissible = true,
}) => {
  const styleConfig = TYPE_STYLES[type] || TYPE_STYLES.info;
  const renderedActions =
    actions.length > 0
      ? actions
      : [
          {
            text: 'OK',
          },
        ];

  const handleActionPress = action => {
    action?.onPress?.();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <TouchableWithoutFeedback
        onPress={() => {
          if (dismissible) {
            onClose();
          }
        }}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modal}>
              <View
                style={[
                  styles.iconWrapper,
                  {backgroundColor: styleConfig.background},
                ]}>
                <Ionicons
                  name={styleConfig.icon}
                  size={42}
                  color={styleConfig.color}
                />
              </View>
              {!!title && <Text style={styles.title}>{title}</Text>}
              {!!message && <Text style={styles.message}>{message}</Text>}
              <View
                style={[
                  styles.actions,
                  renderedActions.length > 2 && styles.actionsWrap,
                ]}>
                {renderedActions.map((action, idx) => {
                  const variant = action.variant || (idx === 0 ? 'primary' : 'ghost');
                  return (
                    <TouchableOpacity
                      key={`${action.text}-${idx}`}
                      style={[
                        styles.actionButton,
                        variant === 'primary' && [
                          styles.primaryButton,
                          {backgroundColor: styleConfig.color},
                        ],
                        variant === 'outline' && [
                          styles.outlineButton,
                          {borderColor: styleConfig.color},
                        ],
                        variant === 'ghost' && styles.ghostButton,
                      ]}
                      onPress={() => handleActionPress(action)}>
                      <Text
                        style={[
                          styles.actionText,
                          variant === 'primary' && styles.primaryText,
                          variant === 'outline' && {color: styleConfig.color},
                          variant === 'ghost' && {color: '#555'},
                        ]}>
                        {action.text}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default FeedbackModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modal: {
    width: '100%',
    borderRadius: 24,
    backgroundColor: '#fff',
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: {width: 0, height: 4},
    shadowRadius: 12,
    elevation: 10,
  },
  iconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    gap: 12,
  },
  actionsWrap: {
    flexWrap: 'wrap',
  },
  actionButton: {
    flex: 1,
    minWidth: 120,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#E06C0E',
  },
  outlineButton: {
    borderWidth: 1.5,
    borderColor: '#E06C0E',
    backgroundColor: '#fff',
  },
  ghostButton: {
    backgroundColor: '#f5f5f5',
  },
  actionText: {
    fontSize: 15,
    fontWeight: '600',
  },
  primaryText: {
    color: '#fff',
  },
});

