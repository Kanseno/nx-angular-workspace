//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of api_client;

enum CardTemplate {
  premium._(r'premium'),
  artisanale._(r'artisanale'),
  ;

  /// Instantiate a new enum with the provided value.
  const CardTemplate._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CardTemplate] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CardTemplate? fromJson(dynamic value) =>
      CardTemplateTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CardTemplate]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CardTemplate> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardTemplate>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardTemplate.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CardTemplate] to String,
/// and [decode] dynamic data back to [CardTemplate].
class CardTemplateTypeTransformer {
  factory CardTemplateTypeTransformer() =>
      _instance ??= const CardTemplateTypeTransformer._();

  const CardTemplateTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CardTemplate data) => data._value;

  /// Returns the instance of [CardTemplate] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CardTemplate? decode(dynamic data, {bool allowNull = true}) {
    if (data is CardTemplate) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'premium':
          return CardTemplate.premium;
        case r'artisanale':
          return CardTemplate.artisanale;
        default:
          if (!allowNull) {
            throw ArgumentError('Unknown enum value to decode: $data');
          }
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CardTemplateTypeTransformer? _instance;
}
